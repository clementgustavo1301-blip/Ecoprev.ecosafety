import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import {
  encryptPfx,
  formatCpf,
  parseAndValidateA1Certificate,
} from '@/lib/certificate';

export const dynamic = 'force-dynamic';

const MAX_PFX_BYTES = 2 * 1024 * 1024; // 2 MB

function serializeCertificate(cert: {
  id: string;
  fileName: string;
  subjectCn: string;
  subjectCpf: string | null;
  issuerCn: string;
  serialNumber: string;
  thumbprintSha256: string;
  validFrom: Date;
  validTo: Date;
  isIcpBrasil: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  const now = Date.now();
  const validToMs = cert.validTo.getTime();
  const isExpired = now > validToMs;
  const daysRemaining = Math.ceil((validToMs - now) / (1000 * 60 * 60 * 24));

  return {
    id: cert.id,
    fileName: cert.fileName,
    subjectCn: cert.subjectCn,
    subjectCpf: formatCpf(cert.subjectCpf),
    issuerCn: cert.issuerCn,
    serialNumber: cert.serialNumber,
    thumbprintSha256: cert.thumbprintSha256,
    validFrom: cert.validFrom.toISOString(),
    validTo: cert.validTo.toISOString(),
    isIcpBrasil: cert.isIcpBrasil,
    isActive: cert.isActive && !isExpired,
    isExpired,
    daysRemaining,
    updatedAt: cert.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'DOCTOR') {
      return NextResponse.json(
        { error: 'Acesso negado: apenas médicos peritos podem gerenciar certificados A1.' },
        { status: 403 }
      );
    }

    const cert = await prisma.doctorCertificate.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        fileName: true,
        subjectCn: true,
        subjectCpf: true,
        issuerCn: true,
        serialNumber: true,
        thumbprintSha256: true,
        validFrom: true,
        validTo: true,
        isIcpBrasil: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!cert) {
      return NextResponse.json({
        success: true,
        hasCertificate: false,
        certificate: null,
      });
    }

    return NextResponse.json({
      success: true,
      hasCertificate: true,
      certificate: serializeCertificate(cert),
    });
  } catch (error: any) {
    console.error('[Certificate GET] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Erro ao consultar certificado digital A1.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'DOCTOR') {
      return NextResponse.json(
        { error: 'Acesso negado: apenas médicos peritos podem cadastrar certificado A1.' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const password = String(formData.get('password') || '');

    if (!file) {
      return NextResponse.json(
        { error: 'Selecione o arquivo do Certificado Digital A1 (.pfx ou .p12).' },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.pfx') && !lowerName.endsWith('.p12')) {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um arquivo de certificado A1 com extensão .pfx ou .p12.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_PFX_BYTES) {
      return NextResponse.json(
        { error: 'O arquivo do certificado deve ter entre 1 byte e 2 MB.' },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: 'Informe a senha do Certificado Digital A1 para validar a chave privada.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const pfxBuffer = Buffer.from(arrayBuffer);

    // 1. Valida o arquivo PKCS#12 e a senha em memória (a senha NÃO é armazenada no banco!)
    const parsed = parseAndValidateA1Certificate(pfxBuffer, password);

    if (parsed.isExpired) {
      return NextResponse.json(
        {
          error: `Este certificado A1 expirou em ${parsed.validTo.toLocaleDateString('pt-BR')}. Renove o certificado junto à sua Autoridade Certificadora antes de cadastrar.`,
        },
        { status: 400 }
      );
    }

    if (parsed.isNotYetValid) {
      return NextResponse.json(
        {
          error: `Este certificado A1 só inicia sua validade em ${parsed.validFrom.toLocaleDateString('pt-BR')}.`,
        },
        { status: 400 }
      );
    }

    // 2. Criptografa os bytes do .pfx com AES-256-GCM antes de salvar no PostgreSQL
    const encrypted = encryptPfx(pfxBuffer);

    const saved = await prisma.doctorCertificate.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        encryptedPfx: encrypted.encryptedPfx,
        encryptionIv: encrypted.encryptionIv,
        encryptionTag: encrypted.encryptionTag,
        fileName: file.name,
        subjectCn: parsed.subjectCn,
        subjectCpf: parsed.subjectCpf,
        issuerCn: parsed.issuerCn,
        serialNumber: parsed.serialNumber,
        thumbprintSha256: parsed.thumbprintSha256,
        validFrom: parsed.validFrom,
        validTo: parsed.validTo,
        isIcpBrasil: parsed.isIcpBrasil,
        isActive: true,
      },
      update: {
        encryptedPfx: encrypted.encryptedPfx,
        encryptionIv: encrypted.encryptionIv,
        encryptionTag: encrypted.encryptionTag,
        fileName: file.name,
        subjectCn: parsed.subjectCn,
        subjectCpf: parsed.subjectCpf,
        issuerCn: parsed.issuerCn,
        serialNumber: parsed.serialNumber,
        thumbprintSha256: parsed.thumbprintSha256,
        validFrom: parsed.validFrom,
        validTo: parsed.validTo,
        isIcpBrasil: parsed.isIcpBrasil,
        isActive: true,
      },
      select: {
        id: true,
        fileName: true,
        subjectCn: true,
        subjectCpf: true,
        issuerCn: true,
        serialNumber: true,
        thumbprintSha256: true,
        validFrom: true,
        validTo: true,
        isIcpBrasil: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: parsed.isIcpBrasil
        ? 'Certificado Digital A1 ICP-Brasil validado e armazenado com criptografia AES-256-GCM!'
        : 'Certificado Digital A1 validado e armazenado com criptografia AES-256-GCM!',
      certificate: serializeCertificate(saved),
    });
  } catch (error: any) {
    console.error('[Certificate POST] Error:', error);
    const status =
      error?.message?.includes('incorreta') ||
      error?.message?.includes('inválido') ||
      error?.message?.includes('expirou') ||
      error?.message?.includes('não contém')
        ? 400
        : 500;
    return NextResponse.json(
      { error: error?.message || 'Erro ao validar ou salvar o certificado A1.' },
      { status }
    );
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'DOCTOR') {
      return NextResponse.json(
        { error: 'Acesso negado.' },
        { status: 403 }
      );
    }

    await prisma.doctorCertificate.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({
      success: true,
      message: 'Certificado Digital A1 removido da sua conta.',
    });
  } catch (error: any) {
    console.error('[Certificate DELETE] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Erro ao remover certificado A1.' },
      { status: 500 }
    );
  }
}
