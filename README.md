# EcoPrev — Ecoclinic Medicina do Trabalho

**Versão atual:** `1.0.0` ([SemVer 2.0.0](https://semver.org/lang/pt-BR/)) · [Changelog](CHANGELOG.md) · [Política de Versionamento](docs/VERSIONAMENTO.md)

Plataforma web para **perícia médica documental ocupacional**, emissão de laudos no papel timbrado oficial da **Ecoclinic Medicina do Trabalho**, **assinatura digital criptográfica com Certificado A1 (PAdES / ICP-Brasil)** e **verificação pública de autenticidade via QR Code**.

---

## Visão geral

O EcoPrev conecta dois perfis com isolamento de acesso:

- **Empresa parceira (`PARTNER`):** envia dossiês (anamnese, laudos, exames e receitas em PDF ou imagem), acompanha o andamento e baixa os laudos homologados da própria empresa.
- **Médico perito (`DOCTOR`):** recebe a fila de casos, conta com minuta estruturada gerada por IA multimodal a partir dos anexos originais, revisa o dossiê lado a lado e homologa o PDF com assinatura digital A1 (`.pfx`/`.p12`).
- **Verificação pública (`/verificar/[code]`):** página estática somente leitura acessada pelo QR Code impresso no laudo, que confirma autenticidade e integridade sem expor dados do paciente, CPF, empresa solicitante ou conteúdo clínico.

```mermaid
flowchart LR
    P["Empresa parceira"] -->|Upload dossiê + anamnese| S["Supabase Storage"]
    P -->|Cria caso| DB["PostgreSQL / Supabase"]
    DB -->|PDFs e imagens| AI["Pipeline IA (Gemini / OpenAI / Groq)"]
    AI -->|Minuta estruturada| M["Médico perito"]
    M -->|Revisa e informa senha A1| SIG["Assinador PAdES (pdf-lib + signpdf)"]
    SIG -->|PDF assinado + QR Code| S
    SIG -->|Hash SHA-256 + código| DB
    QR["Leitor de QR Code"] -->|/verificar/ECO-...| DB
```

---

## Documentação detalhada

| Documento | Conteúdo |
| --- | --- |
| [Arquitetura e Banco de Dados](docs/ARQUITETURA_E_BANCO.md) | Fluxo ponta a ponta, diagrama ER, tabelas Prisma, autenticação, pipeline de IA, papel timbrado e checklist de segurança |
| [Certificado Digital A1 e Verificação](docs/CERTIFICADO_A1_E_VERIFICACAO.md) | Cofre AES-256-GCM, assinatura PAdES/PKCS#7, carimbo visual com QR Code, página somente leitura e solução de problemas |
| [Referência de Rotas e API](docs/API.md) | Todas as rotas de página (App Router) e endpoints `/api/*`, métodos, permissões, payloads e cabeçalhos |
| [Guia de Uso](docs/GUIA_DE_USO.md) | Manual passo a passo para empresas parceiras, médicos peritos e conferência de autenticidade |
| [Changelog](CHANGELOG.md) | Histórico de alterações por versão (Keep a Changelog 1.1.0) |
| [Política de Versionamento](docs/VERSIONAMENTO.md) | Regras SemVer 2.0.0, Conventional Commits e passo a passo de release |

---

## Stack tecnológica

- **Framework:** Next.js `16.3.4` (App Router + Turbopack) e React `19.2.8`
- **Linguagem:** TypeScript `5`
- **Estilização e ícones:** Tailwind CSS `4.3.3` e `lucide-react`
- **Banco de dados e ORM:** PostgreSQL (Supabase) + Prisma `7.10.0` com `@prisma/adapter-pg` e `pg`
- **Autenticação e arquivos:** Supabase Auth e Supabase Storage (`@supabase/supabase-js`)
- **Assinatura digital A1 e PDF:** `node-forge`, `pdf-lib`, `@signpdf/signpdf`, `@signpdf/placeholder-pdf-lib`, `@signpdf/signer-p12`, `qrcode`
- **IA multimodal:** `@google/generative-ai` (Gemini), `openai` (GPT-4o-mini e cliente compatível para Groq)
  - *Nota:* `@anthropic-ai/sdk` permanece nas dependências de `package.json`, mas o pipeline ativo em `src/lib/ai.ts` utiliza **Gemini → OpenAI → Groq → fallback estruturado**.

---

## Estrutura do projeto

```text
ECOPREV/
├── CHANGELOG.md                         # Histórico de versões (Keep a Changelog / SemVer)
├── docs/                                # Documentação técnica e guia de uso
│   ├── API.md
│   ├── ARQUITETURA_E_BANCO.md
│   ├── CERTIFICADO_A1_E_VERIFICACAO.md
│   ├── GUIA_DE_USO.md
│   └── VERSIONAMENTO.md
├── prisma/
│   ├── schema.prisma                    # Modelos User, DoctorCertificate, Case, Document, Report
│   └── supabase_setup.sql               # Enum Role, limpeza de coluna password e trigger auth.users -> User
├── public/
│   └── letterhead/                      # Ativos PNG oficiais do papel timbrado ECOCLINIC
│       ├── ecoclinic-logo.png
│       ├── ecoclinic-watermark.png
│       └── ecoclinic-contact.png
├── src/
│   ├── app/
│   │   ├── api/                         # 15 rotas REST (auth, cases, upload, ai, doctor, report, cnpj, keepalive)
│   │   ├── doctor/                      # Dashboard, revisão (/review/[id]) e configurações/A1 (/settings)
│   │   ├── partner/                     # Dashboard, novo atendimento (/new-case) e dados da empresa (/settings)
│   │   ├── login/                       # Redirecionamento preservando ?role= e ?onboarding=
│   │   ├── verificar/[code]/            # Comprovante público somente leitura (QR Code)
│   │   ├── globals.css                  # Tokens visuais ECOCLINIC e utilitários CSS
│   │   ├── layout.tsx                   # Layout raiz (Plus Jakarta Sans, JetBrains Mono, Sidebar)
│   │   └── page.tsx                     # Landing page + login/onboarding integrado + validador rápido
│   ├── components/
│   │   ├── ReviewClient.tsx             # Bancada de revisão lado a lado (componente ativo)
│   │   └── Sidebar.tsx                  # Menu lateral (recolhido em 76px no desktop, expande no hover)
│   └── lib/
│       ├── ai.ts                        # OCR paralelo e redação da minuta pericial com fallback
│       ├── auth.ts                      # Leitura e gravação de cookies de sessão
│       ├── certificate.ts               # Parser PKCS#12, validação ICP-Brasil e cofre AES-256-GCM
│       ├── db.ts                        # Instância PrismaPg + heartbeat keepalive (12h)
│       ├── pdf-signer.ts                # Geração do PDF A4 timbrado, carimbo A1 + QR Code e assinatura PAdES
│       └── supabase.ts                  # Cliente Supabase (Auth e Storage)
├── AGENTS.md                            # Regras de compatibilidade do Next.js 16
├── next.config.ts                       # Configuração do Next.js
├── package.json                         # Dependências e scripts
└── prisma7.config.ts                    # Configuração CLI do Prisma 7 (datasource via DATABASE_URL)
```

> **Observação:** existe um arquivo legado em `src/app/doctor/review/[id]/ReviewClient.tsx`; o componente utilizado em produção é `src/components/ReviewClient.tsx`.

---

## Pré-requisitos

- **Node.js** 20 ou superior e **npm**
- Projeto **Supabase** (PostgreSQL, Auth e bucket `documents` no Storage)
- Pelo menos uma chave de API de IA (`GEMINI_API_KEY` recomendada para leitura nativa de PDFs)
- Chave mestra de 32 bytes em hexadecimal (`CERT_ENCRYPTION_KEY`) para criptografia de certificados A1

---

## Configuração do ambiente (`.env`)

Crie um arquivo `.env` na raiz do projeto (ignorado pelo Git via `.env*` em `.gitignore`):

```env
# Banco de dados PostgreSQL (Supabase)
DATABASE_URL="postgresql://USUARIO:SENHA@HOST_POOLER:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://USUARIO:SENHA@HOST_DIRETO:5432/postgres"

# Supabase (Auth e Storage)
NEXT_PUBLIC_SUPABASE_URL="https://SEU_PROJETO.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLICA"

# URL pública da aplicação (usada para compor o link do QR Code nos PDFs assinados)
NEXT_PUBLIC_APP_URL="https://seu-dominio.vercel.app"

# Chave AES-256-GCM para criptografar arquivos .pfx/.p12 (64 caracteres hexadecimais)
CERT_ENCRYPTION_KEY="SUBSTITUA_POR_64_CARACTERES_HEX"

# Provedores de IA (em ordem de fallback)
GEMINI_API_KEY="SUA_CHAVE_GEMINI"
OPENAI_API_KEY="SUA_CHAVE_OPENAI"
GROQ_API_KEY="SUA_CHAVE_GROQ"
```

### Como gerar `CERT_ENCRYPTION_KEY`

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Importante:** mantenha `CERT_ENCRYPTION_KEY` segura e em backup. Alterar ou perder essa chave impede descriptografar os certificados `.pfx` já salvos no banco (os médicos precisariam reenviar seus arquivos).

---

## Executando localmente

1. Instale as dependências (o script `postinstall` executa `prisma generate` automaticamente):

   ```bash
   npm install
   ```

2. Valide o schema Prisma (opcional):

   ```bash
   npx prisma validate
   ```

3. Aplique o script inicial no Supabase (apenas na criação de um ambiente novo), executando `prisma/supabase_setup.sql` no **SQL Editor** do Supabase e garantindo o bucket `documents` no Storage.

4. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

5. Acesse `http://localhost:3000`.

### Scripts disponíveis (`package.json`)

| Comando | Ação |
| --- | --- |
| `npm run dev` | Gera o Prisma Client e sobe o servidor Next.js em modo desenvolvimento |
| `npm run build` | Gera o Prisma Client, compila o projeto com Turbopack e executa checagem TypeScript |
| `npm run start` | Inicia o build de produção |
| `npm run lint` | Executa o ESLint |

---

## Deploy na Vercel

1. Conecte o repositório GitHub (`branch main`) à Vercel.
2. Cadastre todas as variáveis listadas na seção **Configuração do ambiente** em **Project Settings → Environment Variables** (incluindo `CERT_ENCRYPTION_KEY` e `NEXT_PUBLIC_APP_URL`).
3. O comando padrão de build (`npm run build`) já gera o Prisma Client automaticamente.
4. **Pontos de atenção em produção (serverless):**
   - As rotas `/api/ai/process` e `/api/report/sign` declaram `export const maxDuration = 60` (60 segundos).
   - Os ativos do papel timbrado em `public/letterhead/*.png` devem ser lidos com caminhos literais em `readFileSync(join(process.cwd(), 'public', 'letterhead', '<arquivo>.png'))` para que o *Node File Trace* (NFT) da Vercel inclua os PNGs no bundle serverless.
   - O endpoint `/api/keepalive` (`GET`/`POST`) executa `SELECT do_keepalive_ping();` e pode ser acionado por cron externo para evitar pausa por inatividade em planos gratuitos do Supabase.
