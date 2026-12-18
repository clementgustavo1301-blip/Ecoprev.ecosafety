# Referência de Rotas e API

Catálogo das páginas (Next.js App Router) e de todos os endpoints REST sob `src/app/api/`.

---

## 1. Rotas de página (App Router)

| Rota | Tipo | Acesso | Descrição |
| --- | --- | --- | --- |
| `/` | Estática | Pública | Página inicial com login/onboarding integrado, fluxo em 4 etapas (amostra A4), validador rápido de código e rodapé institucional |
| `/login` | Dinâmica | Pública | Redireciona para `/` preservando `?role=` e `?onboarding=` |
| `/verificar/[code]` | Dinâmica | Pública | Comprovante de autenticidade **100% somente leitura** (sem menu lateral, sem links/botões/campos, `noindex`) |
| `/partner/dashboard` | Dinâmica | `PARTNER` | Painel **Meus atendimentos** com contadores, status, badges de assinatura e ações `Validar` / `Baixar PDF` |
| `/partner/new-case` | Estática (client guard) | `PARTNER` | Abertura de **Novo atendimento** com anamnese e upload múltiplo drag-and-drop |
| `/partner/settings` | Estática (client guard) | `PARTNER` | **Dados da empresa** com consulta de CNPJ |
| `/doctor/dashboard` | Dinâmica | `DOCTOR` | **Fila pericial** com status do certificado A1, casos pendentes e últimos 15 concluídos (com contador total real) |
| `/doctor/review/[id]` | Dinâmica | `DOCTOR` | Bancada de revisão lado a lado (`Editar` / `Leitura`), visualização de anexos, reprocessamento IA e assinatura A1 |
| `/doctor/settings` | Estática (client guard) | `DOCTOR` | **Perfil e certificado A1** (CRM, especialidade, upload/substituição/remoção de `.pfx`/`.p12` e prévia do carimbo) |

---

## 2. Endpoints da API (`/api/*`)

### Autenticação e perfil

| Endpoint | Método | Acesso | Payload / Parâmetros | Descrição |
| --- | --- | --- | --- | --- |
| `/api/auth/login` | `POST` | Pública | JSON: `{ email, password, role? }` | Autentica via Supabase Auth (`signInWithPassword`), valida perfil (`DOCTOR`/`PARTNER`), cria cookies `ecoprev_session` e `ecoprev_sb_token` e indica se `mustChangePassword` exige onboarding |
| `/api/auth/logout` | `POST` | Pública | — | Remove os cookies `ecoprev_session` e `ecoprev_sb_token` |
| `/api/auth/register` | `POST` | Pública | JSON: `{ email, password, name, role, crm?, specialty?, cnpj?, tradeName?, phone?, address? }` | Registra usuário no Supabase Auth e sincroniza metadados de perfil |
| `/api/auth/me` | `GET` | Autenticada | — | Retorna `{ authenticated, user }` do usuário logado na sessão atual |
| `/api/auth/complete-profile` | `POST` | Autenticada | JSON: `{ newPassword, ... }` (`DOCTOR`: `name, crm, specialty`; `PARTNER`: `cnpj, companyName, tradeName, phone, address`) | Conclui o primeiro acesso obrigatório, atualiza a senha e grava `mustChangePassword = false` |
| `/api/profile` | `GET` | Autenticada | — | Retorna os dados cadastrais do usuário logado |
| `/api/profile` | `PUT` | Autenticada | JSON (`DOCTOR`: `name, crm, specialty, phone`; `PARTNER`: `cnpj, name, tradeName, phone, address`) | Atualiza os dados cadastrais do perfil logado |

### Casos, upload e IA

| Endpoint | Método | Acesso | Payload / Parâmetros | Descrição |
| --- | --- | --- | --- | --- |
| `/api/upload` | `POST` | Autenticada | `multipart/form-data`: campo `files` (um ou mais arquivos) | Envia PDFs/imagens para o bucket `documents` do Supabase Storage em `{userId}/{timestamp}-{rand}-{arquivo}` e retorna `{ success, urls }` |
| `/api/cases/create` | `POST` | `PARTNER` | JSON: `{ patientName, anamnesis?, documents }` | Cria o `Case` (status inicial `PENDING_DOCS`) e os registros `Document` vinculados à empresa logada |
| `/api/ai/process` | `POST` | Autenticada (`maxDuration = 60`) | JSON: `{ caseId }` | Executa OCR paralelo e geração da minuta pericial (`Gemini → OpenAI → Groq → fallback`), salva em `Report` e atualiza o caso para `PENDING_REVIEW` |

### Certificado Digital A1

| Endpoint | Método | Acesso | Payload / Parâmetros | Descrição |
| --- | --- | --- | --- | --- |
| `/api/doctor/certificate` | `GET` | `DOCTOR` | — | Retorna metadados do certificado A1 ativo (sem `encryptedPfx`, sem `iv`/`tag` e sem senha), incluindo `isExpired` e `daysRemaining` |
| `/api/doctor/certificate` | `POST` | `DOCTOR` | `multipart/form-data`: `file` (`.pfx`/`.p12`, máx. 2 MB) e `password` | Valida o PKCS#12 em memória, extrai metadados X.509/CPF, criptografa com AES-256-GCM e grava/atualiza `DoctorCertificate` sem salvar a senha |
| `/api/doctor/certificate` | `DELETE` | `DOCTOR` | — | Remove o certificado A1 armazenado do médico logado |

### Laudos e verificação pública

| Endpoint | Método | Acesso | Payload / Parâmetros | Descrição |
| --- | --- | --- | --- | --- |
| `/api/report/sign` | `POST` | `DOCTOR` (`maxDuration = 60`) | JSON: `{ caseId, content?, certificatePassword?, allowWithoutA1? }` | Gera e assina o PDF A4 PAdES com o certificado A1 (ou assinatura eletrônica simples quando `allowWithoutA1: true` e sem A1 ativo), envia ao Storage em `signed-reports/{caseId}/{signatureCode}.pdf`, grava metadados/hash e marca o caso como `COMPLETED` |
| `/api/report/download/[id]` | `GET` | Autenticada | Path: `id` (`caseId`); Query opcional: `preview=1` (apenas `DOCTOR`) | Se concluído, sem `preview=1` e com `signedPdfUrl`, retorna o PDF binário original intacto (`Content-Type: application/pdf`, headers `X-Signature-Code` e `X-Signature-Hash`). Caso contrário, retorna o HTML timbrado de prévia/fallback. Parceiros só acessam laudos concluídos da própria empresa (`403`/`404` nos demais casos) |
| `/api/report/verify/[code]` | `GET` | Pública | Path: `code` (`ECO-AAAA-XXXXXXXX`) | Valida autenticidade de um laudo `COMPLETED`. Retorna `200` com status, código, tipo, data, médico/CRM, hash do PDF e dados X.509 (CN sem `:CPF`), `400` para formato inválido e `404` quando não localizado. Headers: `Cache-Control: no-store, no-cache, must-revalidate` e `X-Robots-Tag: noindex, nofollow` |

#### Exemplo de resposta de `GET /api/report/verify/[code]` (`200 OK`)

```json
{
  "valid": true,
  "signatureCode": "ECO-2026-XXXXXXXX",
  "signatureType": "A1_ICP_BRASIL",
  "signedAt": "2026-12-18T17:00:00.000Z",
  "doctorName": "Dr. Nome Exemplo",
  "doctorCrm": "CRM/RN 00000",
  "signatureHash": "<sha256-do-pdf-assinado>",
  "certificate": {
    "subject": "NOME DO TITULAR",
    "issuer": "Autoridade Certificadora Exemplo",
    "serialNumber": "00AA11BB22CC",
    "thumbprintSha256": "<sha256-do-certificado>"
  }
}
```

### Utilidades

| Endpoint | Método | Acesso | Payload / Parâmetros | Descrição |
| --- | --- | --- | --- | --- |
| `/api/cnpj/[cnpj]` | `GET` | Pública | Path: `cnpj` (14 dígitos) | Consulta dados cadastrais da empresa via BrasilAPI com fallback para ReceitaWS |
| `/api/keepalive` | `GET`, `POST` | Pública | — | Executa `SELECT do_keepalive_ping();` no PostgreSQL (grava e recicla 1 KB) para evitar pausa por inatividade no Supabase |
