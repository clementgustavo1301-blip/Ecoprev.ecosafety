# Guia de Uso — EcoPrev

Manual prático para **Empresas Parceiras**, **Médicos Peritos** e **conferência de autenticidade**.

---

## 1. Para a Empresa Parceira

### Primeiro acesso
1. Acesse a página inicial do EcoPrev e selecione a aba **Empresa parceira**.
2. Informe o e-mail e a senha provisória recebidos e clique em entrar.
3. Na tela de **primeiro acesso obrigatório**, informe o **CNPJ** (use a busca automática para preencher razão social, nome fantasia e endereço), crie sua **nova senha pessoal** e confirme.

### Enviar um novo atendimento
1. Passe o mouse sobre o menu lateral esquerdo (ele fica recolhido e abre automaticamente) e clique em **Novo atendimento**.
2. Informe o nome completo do colaborador(a) avaliado(a) e o relato/anamnese ocupacional (função exercida, contexto do afastamento ou motivo da perícia).
3. Arraste ou selecione os arquivos do dossiê (laudos médicos, exames, receitas e atestados em PDF ou imagem). Você pode adicionar mais arquivos em etapas ou remover itens individuais pelo botão `×`.
4. Envie o atendimento. A plataforma fará o upload e iniciará a leitura automática para encaminhar o caso à fila do médico perito.

### Acompanhar e baixar laudos
- Em **Meus atendimentos**, acompanhe o status de cada protocolo (`Aguardando revisão`, `Em processamento` ou `Concluído`) e o selo da assinatura (`ICP-Brasil A1` quando assinado digitalmente).
- Quando o laudo estiver **Concluído**:
  - **Baixar PDF:** baixa o arquivo PDF oficial assinado digitalmente no papel timbrado da Ecoclinic.
  - **Validar:** abre a página de comprovante de autenticidade do código daquele laudo.

---

## 2. Para o Médico Perito

### Primeiro acesso e perfil
1. Na página inicial, selecione a aba **Médico perito** e faça login com e-mail e senha.
2. No primeiro acesso, defina sua **nova senha pessoal** e preencha **nome completo com título**, **CRM com UF** (ex.: `CRM/RN 12345`) e **especialidade**.

### Cadastrar o Certificado Digital A1 (`.pfx` ou `.p12`)
1. Passe o mouse sobre o menu lateral esquerdo e abra **Perfil e certificado A1**.
2. No bloco do certificado A1, selecione o arquivo `.pfx` ou `.p12` (até 2 MB) e digite a senha do certificado **apenas para validação**.
3. Clique em **Validar e salvar certificado A1**.
   - O arquivo é criptografado com **AES-256-GCM** antes de ser salvo.
   - **Sua senha nunca é armazenada** — ela será solicitada apenas no momento em que você assinar cada laudo.
   - Na lateral direita é exibida a prévia fiel do carimbo discreto acima do seu nome e CRM.
   - Você pode substituir ou remover o certificado a qualquer momento.

### Revisar e homologar um laudo
1. Na **Fila pericial**, clique em um caso pendente para abrir a bancada de revisão lado a lado.
2. À esquerda, consulte os anexos originais do dossiê (com opção de abrir em modal ampliado).
3. À direita, revise a minuta estruturada gerada pela IA:
   - Alterne entre as abas **Editar** (texto Markdown) e **Leitura** (visualização formatada).
   - Se desejar refazer a análise automática após revisar os anexos, use **Reprocessar IA**.
   - Ajuste qualquer trecho livremente — a decisão clínica final é sempre do médico.
4. Quando o parecer estiver pronto, clique em **Assinar e homologar**, informe a senha do seu certificado A1 e confirme.
5. O sistema gera o PDF oficial timbrado com o carimbo discreto + QR Code acima do seu nome, embute a assinatura criptográfica PAdES e libera o laudo imediatamente para a empresa parceira.

> **Dica de navegação:** no computador, o menu lateral fica sempre recolhido (em ícones) para deixar mais espaço útil para a leitura do laudo; basta passar o mouse sobre a barra esquerda para expandi-lo.

---

## 3. Como validar a autenticidade de um laudo

Qualquer pessoa com o PDF assinado em mãos pode conferir sua autenticidade de duas formas:

1. **Pelo QR Code impresso no carimbo:** aponte a câmera do celular para o QR Code ao lado do carimbo digital (ou digite o código `ECO-AAAA-XXXXXXXX` no campo **Validar** da página inicial).
   - A página exibida é **exclusivamente de consulta (somente leitura)** e confirma se a assinatura é válida, o médico signatário/CRM, a data/hora em Brasília, os dados do certificado X.509 e o hash SHA-256 do PDF.
   - Por sigilo médico (CFM) e LGPD, **não** são exibidos nome do paciente, CPF, empresa solicitante nem o conteúdo do laudo.
2. **Validação criptográfica independente:** para laudos assinados com certificado **e-CPF A1 ICP-Brasil**, abra o PDF no **Adobe Acrobat Reader** ou envie o arquivo em `https://validar.iti.gov.br` para conferir a integridade matemática e a cadeia certificadora.
