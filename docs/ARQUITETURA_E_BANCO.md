# Arquitetura e Banco de Dados

Este documento descreve o fluxo operacional do **EcoPrev**, a modelagem PostgreSQL/Prisma, a autenticação, o pipeline de IA, o papel timbrado e o estado de segurança.

---

## 1. Fluxo ponta a ponta

```mermaid
sequenceDiagram
    actor Partner as Empresa parceira
    participant App as Next.js (App Router)
    participant Storage as Supabase Storage (documents)
    participant DB as PostgreSQL (Supabase)
    participant AI as IA (Gemini / OpenAI / Groq)
    actor Doctor as Médico perito
    actor Auditor as Verificador (QR Code)

    Partner->>App: POST /api/upload (PDFs e imagens)
    App->>Storage: Salva em {userId}/{timestamp}-{rand}-{arquivo}
    Storage-->>App: URLs dos arquivos
    Partner->>App: POST /api/cases/create (patientName, anamnesis, documents)
    App->>DB: Cria Case (PENDING_DOCS) e Document[]
    Partner->>App: POST /api/ai/process (caseId)
    App->>DB: Atualiza status -> PROCESSING_AI
    App->>AI: Etapa 1 (OCR paralelo) + Etapa 2 (Minuta pericial)
    AI-->>App: suggestedCIDs, causalNexus, draftContent
    App->>DB: Salva Report e atualiza status -> PENDING_REVIEW

    Doctor->>App: Abre /doctor/review/[id] (dossiê lado a lado)
    Doctor->>App: POST /api/report/sign (caseId, content, certificatePassword)
    App->>DB: Lê DoctorCertificate (AES-256-GCM)
    App->>App: Descriptografa .pfx em memória e valida senha
    App->>App: Gera PDF A4 timbrado + carimbo + QR Code + PAdES
    App->>Storage: Salva em signed-reports/{caseId}/{signatureCode}.pdf
    App->>DB: Atualiza Report (metadados X.509, hash, código) e Case -> COMPLETED

    Partner->>App: GET /api/report/download/[id]
    App-->>Partner: PDF binário original intacto
    Auditor->>App: GET /verificar/{signatureCode}
    App-->>Auditor: Comprovante estático somente leitura
```

### Ciclo de status do caso (`Case.status`)

| Status | Significado |
| --- | --- |
| `PENDING_DOCS` | Caso criado, aguardando processamento inicial |
| `PROCESSING_AI` | Pipeline de leitura OCR e geração de minuta em execução |
| `PENDING_REVIEW` | Minuta pronta na fila do médico perito para auditoria |
| `COMPLETED` | Laudo homologado/assinado e liberado para a empresa parceira |

---

## 2. Modelagem de dados (`prisma/schema.prisma`)

O projeto usa **Prisma 7** com `provider = "postgresql"` e adaptador `PrismaPg` (`@prisma/adapter-pg`), configurado em `prisma7.config.ts` e instanciado em `src/lib/db.ts`.

```mermaid
erDiagram
    User ||--o{ Case : "cria (partnerId)"
    User ||--o| DoctorCertificate : "possui (userId)"
    User ||--o{ Report : "assina (signedByDoctorId)"
    Case ||--o{ Document : "contém (caseId)"
    Case ||--o| Report : "gera (caseId)"

    User {
        string id PK
        string email UK
        string name
        Role role
        string crm
        string specialty
        string cnpj
        string tradeName
        string phone
        string address
        boolean mustChangePassword
        datetime createdAt
        datetime updatedAt
    }

    DoctorCertificate {
        string id PK
        string userId FK
        string encryptedPfx
        string encryptionIv
        string encryptionTag
        string fileName
        string subjectCn
        string subjectCpf
        string issuerCn
        string serialNumber
        string thumbprintSha256
        datetime validFrom
        datetime validTo
        boolean isIcpBrasil
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    Case {
        string id PK
        string partnerId FK
        string status
        string patientName
        string anamnesis
        datetime createdAt
        datetime updatedAt
    }

    Document {
        string id PK
        string caseId FK
        string type
        string url
        datetime createdAt
    }

    Report {
        string id PK
        string caseId FK
        string suggestedCIDs
        string causalNexus
        string finalContent
        datetime signedAt
        string signedByDoctorId FK
        string signedByDoctorName
        string signedByDoctorCrm
        string signedPdfUrl
        string signatureType
        string signatureHash
        string signatureCode UK
        string certificateSubject
        string certificateIssuer
        string certificateSerial
        string certificateThumbprint
        datetime certificateValidTo
        datetime createdAt
        datetime updatedAt
    }
```

### Detalhes relevantes

- **Enum `Role`:** `PARTNER` (empresa parceira) e `DOCTOR` (médico perito).
- **Índices:** `DoctorCertificate(validTo)`, `Case(partnerId)`, `Document(caseId)`, `Report(signedByDoctorId)`, além das chaves únicas `User.email`, `DoctorCertificate.userId`, `Report.caseId` e `Report.signatureCode`.
- **Integridade referencial:**
  - `DoctorCertificate.user` usa `onDelete: Cascade`.
  - `Report.signedByDoctor` usa `onDelete: SetNull` (preserva o histórico do laudo e os snapshots `signedByDoctorName` / `signedByDoctorCrm` mesmo se a conta do médico for removida).
- **Tabela auxiliar `_keepalive` (Supabase):** usada pela função `public.do_keepalive_ping()` para gravar e reciclar 1 KB periodicamente e evitar pausa por inatividade no Supabase. O `src/lib/db.ts` também agenda um `setInterval` de 12 horas em memória e o endpoint `/api/keepalive` expõe a mesma função via HTTP.

---

## 3. Autenticação e sincronização de usuários

- **Sem senha em `public."User"`:** a autenticação primária é feita no **Supabase Auth** (`supabase.auth.signInWithPassword` em `src/app/api/auth/login/route.ts`). O script `prisma/supabase_setup.sql` garante a remoção de eventual coluna legada `password`.
- **Sincronização automática:** a trigger `on_auth_user_created` em `auth.users` chama `public.handle_new_auth_user()` (`SECURITY DEFINER`, `search_path = public`), criando ou atualizando o registro correspondente em `public."User"` com o `role` dos metadados (`DOCTOR` ou padrão `PARTNER`).
- **Primeiro acesso obrigatório (`mustChangePassword`):** novos usuários (ou contas com senha redefinida) são direcionados ao fluxo de onboarding (`/?role=...&onboarding=true`), onde definem a nova senha pessoal e completam CRM/especialidade (`DOCTOR`) ou CNPJ/dados cadastrais (`PARTNER`) via `POST /api/auth/complete-profile`.
- **Cookies de sessão (`src/lib/auth.ts`):**
  - `ecoprev_session`: armazena o `userId`, `HttpOnly`, `SameSite=Lax`, `Secure` em produção, validade de **7 dias**.
  - `ecoprev_sb_token`: armazena o `access_token` do Supabase (quando presente), `HttpOnly`, `SameSite=Lax`, `Secure` em produção, validade de **2 horas**.

---

## 4. Pipeline de IA multimodal (`src/lib/ai.ts`)

O processamento ocorre em duas etapas quando `POST /api/ai/process` é chamado (`maxDuration = 60`):

1. **Etapa 1 — OCR e leitura documental paralela (`extractTextFromMultipleImages`):**
   - Baixa e envia todos os anexos (PDFs multipágina e imagens) em paralelo via `Promise.all`.
   - Ordem de modelos Gemini: `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-3-flash-preview`, `gemini-3.5-flash`, `gemini-flash-lite-latest`.
   - Fallback para OpenAI (`gpt-4o-mini`), enviando PDFs como `type: 'file'` e imagens como `type: 'image_url'`.
2. **Etapa 2 — Redação da minuta pericial (`SYSTEM_PROMPT`):**
   - Gera resposta JSON estrita contendo `suggestedCIDs`, `causalNexus` e `draftContent` (Markdown em 3ª pessoa, linguagem médico-pericial).
   - Estrutura obrigatória em 4 seções:
     1. `## 1. Histórico Profissional e Queixa Principal`
     2. `## 2. Análise Documental e de Imagens` (subseções cronológicas `### 2.1`, `### 2.2`... + `### Síntese da Evolução Documental`)
     3. `## 3. Discussão Técnica e Nexo Causal` (incluindo Classificação de Schilling: Grupo I = causa necessária; Grupo II = fator contributivo; Grupo III = provocador/agravador de distúrbio preexistente; ou doença não ocupacional)
     4. `## 4. Conclusão Pericial` (CIDs comprovados, nexo ocupacional, capacidade laborativa e recomendações)
   - Cadeia de fallback da redação:
     1. **Gemini:** `gemini-3-flash-preview` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.5-flash` → `gemini-flash-lite-latest`
     2. **OpenAI:** `gpt-4o-mini` (timeout 30s)
     3. **Groq (fallback textual):** `qwen/qwen3.8-27b` → `openai/gpt-oss-120b` (timeout 25s)
     4. **Fallback estruturado de emergência:** devolve minuta-base com o texto OCR extraído para o médico completar manualmente.

---

## 5. Interface, navegação e papel timbrado

- **Identidade visual (`src/app/globals.css` e `src/app/layout.tsx`):**
  - Fontes: `Plus Jakarta Sans` (interface) e `JetBrains Mono` (códigos, hashes, CRM, CNPJ).
  - Paleta clínica clara: fundo `#F3F6FA`, superfícies `#FFFFFF`, azul institucional `#1B72B8` / `#124E82`, faixas em degrau `#6CA1FF` / `#99BEFF` / `#D5E4FF`, verde `#0B8765` reservado a estados verificados/homologados.
  - `html` e `body` utilizam `overflow-x: clip` (em vez de `overflow-x: hidden`) para manter o comportamento de `position: sticky`.
- **Menu lateral (`src/components/Sidebar.tsx`):**
  - Exibido por **lista de permissão** apenas em `/doctor/*` e `/partner/*`.
  - No desktop (`lg+`), permanece **fixo e sempre recolhido** em `76px` (`fixed top-0 left-0`, `z-40`), sem botão de expandir, abrindo suavemente para `252px` no hover (`group-hover/sidebar`) e foco de teclado (`has-[:focus-visible]`), sobrepondo o conteúdo sem deslocá-lo graças a um espaçador fixo de `76px`.
  - A faixa **EcoPrev / Portal do parceiro** é exibida somente no portal do parceiro; no portal do médico a navegação inicia diretamente abaixo da logo.
- **Papel timbrado A4 (`public/letterhead/`):**
  - Usa os PNGs oficiais (`ecoclinic-logo.png`, `ecoclinic-watermark.png`, `ecoclinic-contact.png`) e as cores exatas `#6CA1FF`, `#99BEFF` e `#D5E4FF`.
  - Na assinatura com A1 (`src/lib/pdf-signer.ts`), o PDF A4 é gerado diretamente em `pdf-lib`.
  - Em pré-visualizações (`?preview=1`) ou laudos legados sem `signedPdfUrl`, `src/app/api/report/download/[id]/route.ts` renderiza o fallback HTML com o mesmo papel timbrado.

---

## 6. Segurança e melhorias recomendadas

### Já implementado

- **RLS ativo** nas 6 tabelas públicas do Supabase (`Case`, `DoctorCertificate`, `Document`, `Report`, `User`, `_keepalive`), bloqueando leitura direta via REST com a chave `anon`.
- **Funções protegidas:** `handle_new_auth_user`, `update_user_password` e `do_keepalive_ping` com `search_path` fixado e acesso público revogado na RPC de senha.
- **Cofre A1 criptografado** com AES-256-GCM e senha *zero-knowledge* (nunca persistida).
- **Verificação pública isolada** (sem dados de paciente, CPF, empresa ou `caseId`, `noindex`, `no-store`, zero elementos interativos).
- **Arquivos sensíveis fora do Git:** `.env*`, `*.pem`, `*.pfx` e `*.p12` listados no `.gitignore`.

### Melhorias opcionais (backlog de endurecimento)

1. **Revogar `GRANT`s padrão em `DoctorCertificate`** (defesa em profundidade além do RLS), executando no SQL Editor do Supabase:
   ```sql
   REVOKE ALL ON public."DoctorCertificate" FROM anon, authenticated;
   ```
2. **Restringir a política do bucket `documents` (`storage.objects`):** hoje a política legada `"Public Access"` concede `ALL` para `{public}` porque `/api/upload` e `/api/report/sign` ainda usam o cliente `anon`. Para blindar o Storage sem interromper envios, configure `SUPABASE_SERVICE_ROLE_KEY` no `.env` e na Vercel, crie um cliente servidor exclusivo com `service_role` para essas duas rotas e restrinja as políticas do bucket.
3. **Assinar o cookie `ecoprev_session`:** atualmente `src/lib/auth.ts` armazena o `userId` diretamente em cookie `HttpOnly`. Recomenda-se evoluir para token assinado (HMAC/JWT com segredo dedicado) ou validação direta de sessão no Supabase Auth.
4. **Remover fallbacks hardcoded em `src/lib/supabase.ts`:** manter URL e chave estritamente via variáveis de ambiente (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
5. **Ativar *Leaked Password Protection*** nas configurações do Supabase Auth.
