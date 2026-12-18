# Changelog

Todas as alterações relevantes do **EcoPrev** são documentadas neste arquivo.

O formato segue o padrão [Keep a Changelog 1.1.0](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adota o [Versionamento Semântico 2.0.0 (SemVer)](https://semver.org/lang/pt-BR/).

---

## [Unreleased]

### Planejado (segurança / defesa em profundidade)
- Revogar `GRANT`s padrão de tabela em `public."DoctorCertificate"` para `anon` e `authenticated` (RLS já bloqueia o acesso).
- Migrar uploads e gravação de PDFs assinados (`/api/upload` e `/api/report/sign`) para `SUPABASE_SERVICE_ROLE_KEY` e restringir a política do bucket `documents` em `storage.objects`.
- Assinar criptograficamente o cookie de sessão `ecoprev_session` (HMAC/JWT) ou validar diretamente a sessão do Supabase Auth.
- Remover fallbacks hardcoded em `src/lib/supabase.ts` e ativar *Leaked Password Protection* no Supabase Auth.

---

## [1.0.0] - 2026-12-18

Primeira versão estável em produção do **EcoPrev — Ecoclinic Medicina do Trabalho**, cobrindo o fluxo completo de perícia médica documental, assinatura digital A1 ICP-Brasil e verificação pública via QR Code.

### Adicionado
- **Certificado Digital A1 (`.pfx`/`.p12`):** cofre criptografado em `public."DoctorCertificate"` usando AES-256-GCM (IV de 12 bytes, tag de 16 bytes e `CERT_ENCRYPTION_KEY`), validação PKCS#12 em memória via `node-forge`, extração de CPF (CN `:CPF` e OID ICP-Brasil `2.16.76.1.3.1`) e arquitetura *zero-knowledge* (senha nunca armazenada).
- **Assinatura digital PAdES / PKCS#7:** geração de PDF A4 no servidor com `pdf-lib` + `@signpdf` (`useObjectStreams: false`, `signatureLength: 16384`), hash SHA-256 do PDF final e código único `ECO-AAAA-XXXXXXXX`.
- **Carimbo digital discreto + QR Code:** selo compacto (`304 × 54 pt`) centralizado logo acima da linha de assinatura e do nome/CRM do médico, com dados essenciais do certificado X.509 e QR Code à direita; prévias atualizadas em `/doctor/settings` e na amostra A4 da página inicial.
- **Papel timbrado oficial ECOCLINIC:** ativos PNG originais em `public/letterhead/` (`ecoclinic-logo.png`, `ecoclinic-watermark.png`, `ecoclinic-contact.png`) e paleta `#6CA1FF`, `#99BEFF`, `#D5E4FF`.
- **Verificação pública (`/verificar/[code]` e `/api/report/verify/[code]`):** comprovante 100% estático e somente leitura (zero links, botões, formulários ou menu lateral), `noindex/nofollow/nocache` e cabeçalhos `Cache-Control: no-store`.
- **Download binário intacto:** `/api/report/download/[id]` entrega os bytes originais do PDF A1 assinado com cabeçalhos `X-Signature-Code` e `X-Signature-Hash` (preservando a validade da assinatura) e mantém fallback HTML timbrado para prévias e laudos legados.
- **Revisão lado a lado:** bancada em `src/components/ReviewClient.tsx` com dossiê original à esquerda, abas **Editar** / **Leitura**, modal de anexos, botão **Reprocessar IA** e modal de assinatura A1.
- **Autenticação, onboarding e perfis:** integração com Supabase Auth + trigger `handle_new_auth_user()`, troca obrigatória de senha no primeiro acesso (`mustChangePassword`), consulta automática de CNPJ (`/api/cnpj/[cnpj]` via BrasilAPI/ReceitaWS) e telas de configuração para médico (`/doctor/settings`) e parceiro (`/partner/settings`).
- **Keepalive do banco:** endpoint `/api/keepalive` (`GET`/`POST`) e rotina `do_keepalive_ping()` para evitar pausa por inatividade no Supabase.
- **Documentação completa:** `README.md`, `docs/ARQUITETURA_E_BANCO.md`, `docs/CERTIFICADO_A1_E_VERIFICACAO.md`, `docs/API.md`, `docs/GUIA_DE_USO.md`, `docs/VERSIONAMENTO.md` e este `CHANGELOG.md`.

### Alterado
- **Redesign completo da interface:** tema claro clínico-editorial ECOCLINIC (`Plus Jakarta Sans` + `JetBrains Mono`, fundo `#F3F6FA`, superfícies `#FFFFFF`, azul `#1B72B8`/`#124E82`, verde `#0B8765` para estados verificados).
- **Menu lateral desktop (`Sidebar.tsx`):** sempre recolhido em `76px`, sem botão de expandir, fixo na viewport (`fixed top-0 left-0`, `z-40`) com expansão suave para `252px` no hover/foco de teclado sobrepondo o conteúdo sem deslocá-lo; exibido por lista de permissão apenas em `/doctor/*` e `/partner/*`.
- **Faixa de identidade do portal:** substituída por faixa integrada **EcoPrev / Portal do parceiro** com emblema em degradê azul e indicador vertical reto no item ativo.
- **Pipeline de IA multimodal (`src/lib/ai.ts`):** leitura paralela de PDFs e imagens (OCR) e redação pericial detalhada em 4 seções com cadeia de fallback `Gemini → OpenAI → Groq → fallback estruturado`.
- **Página inicial (`/`):** grade de garantias ajustada para 3 cards com **Certificado A1 (PAdES)** em largura total (`sm:col-span-2`) e protocolo ilustrativo substituído por `#20260001`.
- **Versionamento:** versão do pacote promovida de `0.1.0` para `1.0.0` (primeira release estável em produção).

### Corrigido
- **Fixação da sidebar no scroll:** substituído `overflow-x: hidden` por `overflow-x: clip` em `html` e `body` (`src/app/globals.css`), restaurando `position: sticky` no topo mobile, home e toolbar de revisão.
- **Leitura de PDFs na IA:** adicionado suporte nativo a PDF em paralelo no Gemini e `type: 'file'` no fallback OpenAI, além de `parseJsonResponse`, timeouts e `maxDuration = 60`.
- **Normalização de CRM:** evitada duplicação `CRM CRM` no painel, na verificação pública, no carimbo e no `contactInfo` PAdES.
- **Definição da Classificação de Schilling:** corrigida no prompt pericial (Grupo I = trabalho como causa necessária).
- **Decodificação segura de código:** `decodeURIComponent` protegido com `try/catch` em `/verificar/[code]` e `/api/report/verify/[code]`.

### Removido
- Removido o card **Sigilo e isolamento** da grade principal da página inicial.
- Removida a faixa **EcoPrev / Portal do médico** da barra lateral do portal do médico (mantida no portal do parceiro).
- Removido o botão manual de recolher/expandir do menu lateral desktop.
- Removida a coluna legada `password` de `public."User"` (senhas gerenciadas exclusivamente pelo Supabase Auth) e o auto-cadastro público da página inicial.

### Segurança
- Isolamento multi-tenant entre empresas parceiras em casos, uploads e downloads de laudos.
- RLS habilitado nas 6 tabelas públicas do Supabase (`Case`, `DoctorCertificate`, `Document`, `Report`, `User`, `_keepalive`), `search_path` fixado nas funções SQL e acesso `anon` revogado na RPC `update_user_password`.
- Remoção de nome do paciente, CPF (incluindo sufixo `:CPF` do CN), empresa solicitante, `caseId`/protocolo e conteúdo clínico da página e da API pública `/verificar/[code]`.
- Inclusão de `*.pfx` e `*.p12` no `.gitignore`.

---

## [0.1.0] - 2026-10-27

- Versão inicial de desenvolvimento (`8c3819b`) em Next.js + Prisma + Tailwind CSS, posteriormente evoluída até a release `1.0.0` (sem tags Git anteriores).
