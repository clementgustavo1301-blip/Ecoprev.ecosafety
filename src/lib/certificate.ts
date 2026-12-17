import crypto from 'crypto';
import forge from 'node-forge';

export interface ParsedA1Certificate {
  subjectCn: string;
  subjectCpf: string | null;
  issuerCn: string;
  serialNumber: string;
  thumbprintSha256: string;
  validFrom: Date;
  validTo: Date;
  isExpired: boolean;
  isNotYetValid: boolean;
  daysRemaining: number;
  isIcpBrasil: boolean;
}

export interface EncryptedPfxPayload {
  encryptedPfx: string;
  encryptionIv: string;
  encryptionTag: string;
}

function getEncryptionKey(): Buffer {
  const raw = process.env.CERT_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error(
      'Chave de criptografia CERT_ENCRYPTION_KEY não configurada no servidor. Configure a variável de ambiente CERT_ENCRYPTION_KEY (64 caracteres hex) antes de salvar certificados A1.'
    );
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  // Fallback seguro: deriva chave exata de 32 bytes via SHA-256
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

export function encryptPfx(pfxBuffer: Buffer): EncryptedPfxPayload {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(pfxBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedPfx: encrypted.toString('base64'),
    encryptionIv: iv.toString('base64'),
    encryptionTag: authTag.toString('base64'),
  };
}

export function decryptPfx(payload: EncryptedPfxPayload): Buffer {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.encryptionIv, 'base64');
  const authTag = Buffer.from(payload.encryptionTag, 'base64');
  const ciphertext = Buffer.from(payload.encryptedPfx, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function getAttrValue(attrs: forge.pki.CertificateField[], shortName: string): string | null {
  const found = attrs.find((a) => a.shortName === shortName || a.name === shortName);
  if (!found || !found.value) return null;
  return String(found.value).trim();
}

function extractCpfFromCert(cert: forge.pki.Certificate, subjectCn: string): string | null {
  // 1. Padrão ICP-Brasil no CN: "NOME COMPLETO:12345678901"
  const cnMatch = subjectCn.match(/:(\d{11})\b/);
  if (cnMatch) {
    return cnMatch[1];
  }

  // 2. Extensão subjectAltName -> OID ICP-Brasil PF 2.16.76.1.3.1 (DDMMAAAA + CPF 11 dígitos)
  try {
    const sanExt: any = cert.extensions?.find((ext: any) => ext.name === 'subjectAltName');
    if (sanExt && Array.isArray(sanExt.altNames)) {
      for (const alt of sanExt.altNames) {
        const val = typeof alt.value === 'string' ? alt.value : '';
        // OID 2.16.76.1.3.1 armazena: 8 dígitos data nascimento + 11 dígitos CPF + ...
        const icpMatch = val.match(/\d{8}(\d{11})/);
        if (icpMatch) {
          return icpMatch[1];
        }
      }
    }
  } catch {
    // Ignora falha de leitura de extensão opcional
  }

  return null;
}

export function formatCpf(cpf: string | null | undefined): string | null {
  if (!cpf) return null;
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return cpf;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function parseAndValidateA1Certificate(
  pfxBuffer: Buffer,
  password: string
): ParsedA1Certificate {
  if (!pfxBuffer || pfxBuffer.length < 64) {
    throw new Error('Arquivo de certificado A1 (.pfx/.p12) inválido ou vazio.');
  }

  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    const p12Der = pfxBuffer.toString('binary');
    const p12Asn1 = forge.asn1.fromDer(p12Der, false);
    p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (
      msg.includes('mac') ||
      msg.includes('password') ||
      msg.includes('pkcs#12') ||
      msg.includes('padding') ||
      msg.includes('invalid')
    ) {
      throw new Error('Senha do certificado A1 incorreta ou arquivo .pfx/.p12 corrompido.');
    }
    throw new Error(`Não foi possível abrir o certificado A1: ${err?.message || 'formato inválido'}`);
  }

  // Extrai chave privada
  const shroudedKeyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
    forge.pki.oids.pkcs8ShroudedKeyBag
  ] || [];
  const plainKeyBags = p12.getBags({ bagType: forge.pki.oids.keyBag })[
    forge.pki.oids.keyBag
  ] || [];
  const allKeyBags = [...shroudedKeyBags, ...plainKeyBags].filter((b) => b && b.key);

  if (allKeyBags.length === 0) {
    throw new Error('O arquivo enviado não contém uma chave privada válida (necessária para assinatura A1).');
  }

  const privateKey = allKeyBags[0].key as forge.pki.rsa.PrivateKey;

  // Extrai todos os certificados presentes na cadeia PKCS#12
  const certBags =
    p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  const certs = certBags
    .map((bag) => bag?.cert)
    .filter((c): c is forge.pki.Certificate => Boolean(c));

  if (certs.length === 0) {
    throw new Error('O arquivo enviado não contém nenhum certificado X.509.');
  }

  // Seleciona o certificado folha (titular) cuja chave pública corresponde à chave privada
  let leafCert: forge.pki.Certificate | undefined;
  const privN = (privateKey as any)?.n?.toString?.(16);
  if (privN) {
    leafCert = certs.find((c) => (c.publicKey as any)?.n?.toString?.(16) === privN);
  }
  if (!leafCert) {
    // Fallback: certificado que não é CA (basicConstraints.cA !== true)
    leafCert =
      certs.find((c) => {
        const bc: any = c.getExtension('basicConstraints');
        return !bc || !bc.cA;
      }) || certs[0];
  }

  const subjectCn =
    getAttrValue(leafCert.subject.attributes, 'CN') ||
    getAttrValue(leafCert.subject.attributes, 'O') ||
    'Titular Não Identificado';
  const issuerCn =
    getAttrValue(leafCert.issuer.attributes, 'CN') ||
    getAttrValue(leafCert.issuer.attributes, 'O') ||
    'Emissor Não Identificado';
  const issuerOrg = getAttrValue(leafCert.issuer.attributes, 'O') || '';

  const serialNumber = (leafCert.serialNumber || '').toUpperCase();
  const validFrom = new Date(leafCert.validity.notBefore);
  const validTo = new Date(leafCert.validity.notAfter);

  const now = new Date();
  const isExpired = now.getTime() > validTo.getTime();
  const isNotYetValid = now.getTime() < validFrom.getTime();
  const daysRemaining = Math.ceil((validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Calcula impressão digital SHA-256 do certificado DER
  const certAsn1 = forge.pki.certificateToAsn1(leafCert);
  const certDerBytes = forge.asn1.toDer(certAsn1).getBytes();
  const thumbprintSha256 = crypto
    .createHash('sha256')
    .update(Buffer.from(certDerBytes, 'binary'))
    .digest('hex')
    .toUpperCase();

  const subjectCpf = extractCpfFromCert(leafCert, subjectCn);

  // Detecta cadeia ICP-Brasil (emissor, organização ou cadeia de certificados)
  const chainText = certs
    .map((c) =>
      [
        getAttrValue(c.issuer.attributes, 'O'),
        getAttrValue(c.issuer.attributes, 'CN'),
        getAttrValue(c.subject.attributes, 'O'),
      ]
        .filter(Boolean)
        .join(' ')
    )
    .join(' ')
    .toLowerCase();

  const isIcpBrasil =
    chainText.includes('icp-brasil') ||
    issuerOrg.toLowerCase().includes('icp-brasil') ||
    issuerCn.toLowerCase().includes('icp-brasil') ||
    /\bac\s+(certisign|serasa|soluti|valid|safeweb|fenacon|caixa|correios|serpro|digital|br\s+rfb|imprensa|notarial|oab|cfm)\b/i.test(
      `${issuerCn} ${issuerOrg} ${chainText}`
    );

  return {
    subjectCn,
    subjectCpf,
    issuerCn,
    serialNumber,
    thumbprintSha256,
    validFrom,
    validTo,
    isExpired,
    isNotYetValid,
    daysRemaining,
    isIcpBrasil,
  };
}

export function generateSignatureCode(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ECO-${year}-${rand}`;
}
