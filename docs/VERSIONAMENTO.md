# Política de Versionamento (SemVer)

O **EcoPrev** adota o [Versionamento Semântico 2.0.0 (SemVer)](https://semver.org/lang/pt-BR/) combinado com [Keep a Changelog 1.1.0](https://keepachangelog.com/pt-BR/1.1.0/) e [Conventional Commits](https://www.conventionalcommits.org/pt-br/).

---

## Formato da versão

```text
MAJOR.MINOR.PATCH
```

Exemplo: `1.0.0` (tag Git: `v1.0.0`).

| Componente | Quando incrementar | Exemplo | Prefixo de commit típico |
| --- | --- | --- | --- |
| **`MAJOR`** (`X.0.0`) | Mudança incompatível (*breaking change*): quebra de contrato da API `/api/*`, alteração obrigatória de variável de ambiente/criptografia ou migração destrutiva de banco que exige ação manual | `1.0.0` → `2.0.0` | `feat!:`, `fix!:` ou rodapé `BREAKING CHANGE:` |
| **`MINOR`** (`1.X.0`) | Nova funcionalidade compatível com versões anteriores (ex.: novo filtro no painel, novo campo opcional na API, novo relatório) | `1.0.0` → `1.1.0` | `feat:` |
| **`PATCH`** (`1.0.X`) | Correção de bug, ajuste visual/UI pontual, melhoria de segurança compatível, refatoração interna ou documentação | `1.0.0` → `1.0.1` | `fix:`, `security:`, `docs:`, `refactor:`, `chore:` |

### Pré-lançamentos (opcional)

Para testes antes de publicar uma versão final, use sufixos com hífen:
- `1.1.0-alpha.1` (desenvolvimento inicial)
- `1.1.0-beta.1` (homologação)
- `1.1.0-rc.1` (*release candidate*)

---

## Exemplos práticos no EcoPrev

- Corrigir alinhamento do carimbo ou texto em um botão → **`PATCH`** (`1.0.1`)
- Corrigir política RLS ou migrar upload para `SUPABASE_SERVICE_ROLE_KEY` sem mudar contrato da API → **`PATCH`** (`1.0.2`) *(ou `MINOR` se exigir nova configuração opcional)*
- Adicionar filtro por período/status na fila pericial ou suporte a certificado A3 → **`MINOR`** (`1.1.0`)
- Alterar o formato obrigatório do código público `ECO-AAAA-XXXXXXXX` ou remover campos de `GET /api/report/verify/[code]` → **`MAJOR`** (`2.0.0`)

---

## Onde a versão é registrada

1. **`package.json`** e **`package-lock.json`** (fonte de verdade da versão do pacote).
2. **`CHANGELOG.md`** (histórico agrupado em `Adicionado`, `Alterado`, `Descontinuado`, `Removido`, `Corrigido` e `Segurança`).
3. **`README.md`** (indicador da versão atual no cabeçalho).
4. **Tag Git anotada** no formato `vX.Y.Z` (ex.: `v1.0.0`).

---

## Passo a passo para gerar uma nova release

1. Garanta que a branch `main` está limpa e com o build passando:

   ```bash
   npm run build
   ```

2. Atualize `package.json` e `package-lock.json` sem criar tag ainda:

   ```bash
   npm version patch --no-git-tag-version   # ou minor / major
   ```

3. Mova os itens de `## [Unreleased]` em `CHANGELOG.md` para a nova seção `## [X.Y.Z] - AAAA-MM-DD` e atualize a versão no topo do `README.md`.

4. Faça o commit de release e crie a tag anotada:

   ```bash
   git add package.json package-lock.json CHANGELOG.md README.md
   git commit -m "chore(release): vX.Y.Z"
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   ```

5. Envie o commit e a tag para o GitHub (no PowerShell ou Bash):

   ```bash
   git push origin main --follow-tags
   ```

> **Nota sobre o GitHub Releases:** após enviar a tag `vX.Y.Z`, opcionalmente publique uma *Release* na aba **Releases** do GitHub copiando a seção correspondente do `CHANGELOG.md`.
