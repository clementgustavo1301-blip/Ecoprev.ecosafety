# Certificado Digital A1 e Verificação Pública

Este documento detalha o funcionamento do cofre de certificados A1, da assinatura criptográfica PAdES embutida no PDF e da página pública de verificação por QR Code.

---

## 1. Cofre de Certificado Digital A1 (`src/lib/certificate.ts`)

Cada médico perito (`DOCTOR`) pode armazenar um único certificado digital A1 no formato `.pfx` ou `.p12` (relação 1:1 com `User` via `DoctorCertificate.userId`), com limite de **2 MB** (`MAX_PFX_BYTES = 2 * 1024 * 1024`).

### Validação no upload (`POST /api/doctor/certificate`)

1. Confere se o usuário autenticado possui perfil `DOCTOR` e se o arquivo possui extensão `.pfx`/`.p12` e tamanho válido.
2. Abre e valida o container PKCS#12 em memória com `node-forge` usando a senha informada.
3. Rejeita imediatamente senha incorreta, arquivo corrompido ou certificado sem chave privada/expirado.
4. Extrai os metadados X.509:
   - `subjectCn` (titular)
   - `subjectCpf` — obtido do sufixo `:12345678901` no `CN` (padrão ICP-Brasil) ou da extensão `subjectAltName` com OID ICP-Brasil PF `2.16.76.1.3.1`
   - `issuerCn` (autoridade certificadora)
   - `serialNumber`, `thumbprintSha256`, `validFrom`, `validTo`
   - `isIcpBrasil` (identificação de cadeia ICP-Brasil)
5. Criptografa o buffer `.pfx` original com **AES-256-GCM**:
   - Chave derivada de `CERT_ENCRYPTION_KEY` (64 caracteres hexadecimais = 32 bytes; se outro formato for fornecido, aplica SHA-256 para derivar 32 bytes).
   - **IV aleatório de 12 bytes** por gravação (`encryptionIv`, base64).
   - **Tag de autenticação de 16 bytes** (`encryptionTag`, base64).
   - Salva o texto cifrado em `encryptedPfx` (base64).
6. **Senha nunca armazenada (*zero-knowledge*):** a senha do `.pfx` existe apenas em memória durante a validação do upload e no momento em que o médico assina cada laudo.

---

## 2. Assinatura digital PAdES (`src/lib/pdf-signer.ts`)

Ao homologar um laudo via `POST /api/report/sign`:

1. Se o médico possui `DoctorCertificate` ativo, a senha `certificatePassword` é obrigatória.
2. O `.pfx` é descriptografado em memória (`decryptPfx`) e revalidado com a senha informada (`parseAndValidateA1Certificate`).
3. O sistema gera um código público único no formato `ECO-AAAA-XXXXXXXX` (`generateSignatureCode`, ex.: `ECO-2026-XXXXXXXX`).
4. O PDF A4 (`210 × 297 mm`) é montado com `pdf-lib` no papel timbrado oficial da **Ecoclinic**, contendo:
   - Cabeçalho (`PARECER TÉCNICO MÉDICO-PERICIAL`, protocolo eletrônico e data de emissão)
   - Quadro de metadados (paciente, empresa solicitante e CIDs)
   - Corpo do laudo renderizado a partir do Markdown (com paginação automática e numeração `Página X de Y`)
   - **Carimbo digital A1 discreto** + **QR Code** diretamente acima da assinatura do médico
5. O placeholder PKCS#7 é inserido via `pdflibAddPlaceholder` com `signatureLength: 16384` (espaço suficiente para cadeias intermediárias ICP-Brasil).
6. O documento é salvo com **`useObjectStreams: false`** (requisito obrigatório para compatibilidade PAdES / `@signpdf` v4).
7. A assinatura criptográfica CMS/PKCS#7 é aplicada com `SignPdf` + `P12Signer`.
8. Calcula-se o hash **SHA-256** do PDF binário final (`signatureHash`).
9. O PDF assinado é salvo no Supabase Storage em `signed-reports/{caseId}/{signatureCode}.pdf` e o registro `Report` recebe `signatureType` (`A1_ICP_BRASIL` ou `A1_SELF_SIGNED`), `signedPdfUrl`, `signatureHash`, `signatureCode` e metadados X.509.

> Caso o médico ainda não tenha certificado A1 cadastrado e envie `allowWithoutA1: true`, o sistema registra `signatureType = 'SIMPLE_ELECTRONIC'` (sem assinatura criptográfica PAdES).

---

## 3. Especificação visual do carimbo no PDF

O carimbo foi desenhado para ser **discreto e institucional**, centralizado **logo acima** da linha de assinatura e do nome/CRM do médico:

- **Dimensões:** `304 × 54 pt` (aprox. `107 × 19 mm`), fundo branco puro, borda fina (`0.65 pt`, `#DCE7F7`) e filete lateral esquerdo de `2 pt` (`#1B72B8`).
- **Coluna esquerda (dados essenciais):**
  - Ícone circular verde esmeralda (`#10A37F`) + `ASSINADO DIGITALMENTE • ICP-BRASIL (A1)` (ou `CERTIFICADO A1`)
  - Nome do titular (CN limpo, sem o sufixo `:CPF` duplicado)
  - CPF formatado + `Emissor: <AC>`
  - Data e hora em horário de Brasília (`BRT`) + `Série: <serial>`
  - `Cód.: ECO-AAAA-XXXXXXXX • PAdES • MP 2.200-2/2001`
  - `SHA-256: <thumbprint completo do certificado>`
- **Coluna direita:** QR Code de `44 × 44 pt` (`errorCorrectionLevel: 'M'`, gerado com `qrcode`) apontando para `{origin}/verificar/{signatureCode}`.
- **Abaixo do carimbo:** linha fina (`240 pt`), nome do médico (`10 pt`, negrito) e `CRM • Especialidade` (`8 pt`, com normalização para evitar `CRM CRM`).

---

## 4. Imutabilidade e download do PDF

Em `GET /api/report/download/[id]`:

- Quando o caso está `COMPLETED`, não é prévia (`?preview=1`) e possui `signedPdfUrl`, a API entrega **os bytes originais intactos** do PDF armazenado no Supabase Storage (`Content-Type: application/pdf`), sem reprocessar o arquivo — preservando a validade da assinatura PAdES.
- Cabeçalhos adicionais retornados: `X-Signature-Code` e `X-Signature-Hash`.
- Parceiros só podem baixar laudos concluídos da **própria empresa**; qualquer outra tentativa retorna `403` ou `404`.
- Alterações futuras no visual do carimbo aplicam-se somente a **novos laudos assinados**; PDFs já assinados não podem ser modificados sem nova assinatura.

---

## 5. Página e API pública de verificação

- **Página:** `/verificar/[code]` (`src/app/verificar/[code]/page.tsx`) — Server Component 100% estático e **somente leitura**.
- **API:** `GET /api/report/verify/[code]` (`src/app/api/report/verify/[code]/route.ts`).

### Garantias de privacidade e bloqueio de interação

- **Sem menu lateral:** `Sidebar.tsx` renderiza apenas em `/doctor/*` e `/partner/*`.
- **Zero elementos interativos:** nenhum `<a>`, `<Link>`, `<button>`, `<input>`, `<form>` ou `<nav>` na página de verificação.
- **Validação estrita do código:** regex `/^ECO-\d{4}-[A-F0-9]{8}$/` com tratamento seguro de `decodeURIComponent`.
- **Não indexação e sem cache:** `metadata.robots = { index: false, follow: false, nocache: true }` na página; `Cache-Control: no-store, no-cache, must-revalidate` e `X-Robots-Tag: noindex, nofollow` na API.
- **Campos exibidos vs. ocultados (CFM / LGPD):**

| Exibido na verificação | Nunca exibido / carregado |
| --- | --- |
| Status (`Assinatura digital válida` / `não localizada`) | Nome do paciente |
| Código de verificação (`ECO-AAAA-XXXXXXXX`) | CPF (inclusive sufixo `:CPF` removido do CN) |
| Tipo (`ICP-Brasil A1`, `Certificado A1`, `Eletrônica`) | Empresa solicitante / parceiro |
| Nome e CRM do médico signatário | Protocolo / `caseId` |
| Data e hora da assinatura (Brasília) | CIDs e conteúdo clínico do laudo |
| Titular (CN limpo), AC emissora, série e SHA-256 do cert | URL de download do PDF ou anexos |
| Hash SHA-256 do arquivo PDF assinado | — |

### Validação externa

PDFs assinados com certificado **e-CPF A1 ICP-Brasil** também podem ser validados de forma independente no **Adobe Acrobat Reader** (painel de assinaturas) e no portal oficial do ITI em `https://validar.iti.gov.br`.

---

## 6. Solução de problemas comuns

| Mensagem / Sintoma | Causa provável | Como resolver |
| --- | --- | --- |
| `Chave de criptografia CERT_ENCRYPTION_KEY não configurada` | Variável ausente no `.env` ou na Vercel | Gerar chave hex de 64 caracteres, adicionar na Vercel/ambiente e refazer o deploy |
| `Senha do certificado A1 incorreta ou arquivo .pfx/.p12 corrompido` | Senha digitada incorretamente ou arquivo inválido | Conferir a senha do `.pfx`/`.p12` (o sistema nunca salva a senha) |
| Certificado salvo mas falha ao assinar após troca de ambiente | `CERT_ENCRYPTION_KEY` diferente da usada no upload | Restaurar a chave original ou solicitar que o médico reenvie o `.pfx` em **Perfil e certificado A1** |
| Assinatura antiga ainda aparece em laudo já emitido | PDFs assinados são imutáveis | Comportamento esperado; apenas novos laudos recebem o layout atualizado |
| URL com escape UTF-8 inválido (ex.: `/verificar/%E0%A4%A`) retorna erro HTTP plain-text | Rejeição automática do roteador HTTP do Next.js antes da rota | Não expõe menu, HTML nem stack trace; códigos válidos malformados (ex.: `/verificar/ECO-2026-00000000`) exibem a tela `Assinatura não localizada` |
