import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';

// ═══════════════════════════════════════════════
// CLIENTS (Lazy getters to prevent build-time missing env var errors)
// ═══════════════════════════════════════════════

function getGenAI() {
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
}

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'dummy_key_to_prevent_build_error',
  });
}

function getGroq() {
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY || 'dummy_key_to_prevent_build_error',
    baseURL: 'https://api.groq.com/openai/v1',
  });
}

// Modelos Gemini para OCR/leitura rápida por arquivo (velocidade + suporte nativo a PDF/Visão)
const GEMINI_OCR_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
];

// Modelos Gemini para redação pericial detalhada (equilíbrio entre profundidade técnica e disponibilidade)
const GEMINI_REPORT_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
];

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout após ${ms}ms (${label})`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseJsonResponse(raw: string): Record<string, any> {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Resposta da IA não está em formato JSON válido.');
  }
}

function buildOpenAIContentPart(base64: string, mimeType: string, fileName?: string): any {
  if (mimeType === 'application/pdf') {
    return {
      type: 'file',
      file: {
        filename: fileName || 'documento.pdf',
        file_data: `data:application/pdf;base64,${base64}`,
      },
    };
  }

  return {
    type: 'image_url',
    image_url: {
      url: `data:${mimeType || 'image/jpeg'};base64,${base64}`,
    },
  };
}

export interface ImagePayload {
  base64: string;
  mimeType: string;
  fileName?: string;
}

export interface AIAnalysisResult {
  suggestedCIDs: string;
  causalNexus: string;
  draftContent: string;
}

// ═══════════════════════════════════════════════
// ETAPA 1: Visão e Leitura de PDFs / Imagens / OCR
// ═══════════════════════════════════════════════

const OCR_PROMPT = `Você é um médico perito especialista em análise minuciosa de documentos clínicos e imagens diagnósticas.
Analise INTEGRALMENTE este arquivo (PDF multipágina, laudo médico, atestado, receituário, pedido de exame, prontuário ou imagem médica) com rigor forense e máximo detalhamento.

Se for um DOCUMENTO de texto (PDF, laudo, atestado, exame laboratorial, receita, notificação de receita, pedido de exames):
- Extraia e transcreva TODO o conteúdo clínico relevante de TODAS as páginas com fidelidade literal, sem resumir excessivamente.
- Destaque obrigatoriamente (quando constarem no arquivo):
  1. Tipo exato do documento e número de páginas/vias;
  2. Nome completo do paciente, CPF/RG/data de nascimento (se constarem);
  3. Data de emissão/atendimento e instituição/clínica/unidade de saúde;
  4. Nome completo do médico emissor, especialidade, CRM e RQE;
  5. TODOS os códigos CID (CID-10 e/ou CID-11) exatamente como grafados;
  6. Descrição completa do quadro clínico, histórico, sintomas, achados de exame físico/psíquico, evolução e prognóstico;
  7. Em receituários/prescrições: liste CADA medicamento com nome exato, concentração (mg/ml), posologia, via de administração, horário e duração (em texto manuscrito, leia com máxima atenção; caso alguma palavra esteja realmente ilegível, indique "[ilegível]" sem inventar nomes);
  8. Em pedidos/resultados de exames: liste TODOS os exames solicitados ou valores encontrados;
  9. Período de afastamento, parecer sobre capacidade laboral e conclusões literais do médico assistente.

Se for uma IMAGEM MÉDICA (Radiografia, Ressonância, Ultrassom, Tomografia, Foto de Lesão):
- Descreva detalhadamente os achados radiológicos/clínicos objetivos observados diretamente na imagem.
- Aponte a região anatômica exata, incidência (se identificável), existência ou não de fraturas (traço, alinhamento, desvio, cavalgamento, cominuição, calo ósseo), luxações, alterações articulares ou de tecidos moles.
- Aponte a impressão diagnóstica imagiológica correspondente.

Retorne APENAS o texto extraído e a análise técnica completa do documento. Não inclua saudações nem avisos genéricos.`;

export async function extractTextFromImage(
  imageBase64: string,
  mimeType: string = 'image/jpeg',
  fileName?: string
): Promise<string> {
  const genAI = getGenAI();

  for (const modelName of GEMINI_OCR_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await withTimeout(
        model.generateContent({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
                { text: OCR_PROMPT },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.05,
            maxOutputTokens: 4096,
          },
        }),
        25000,
        `OCR:${modelName}`
      );
      const text = result.response.text();
      if (text && text.trim().length > 0) {
        console.log(`[OCR] Sucesso (${modelName}) para ${fileName || mimeType}`);
        return text.trim();
      }
    } catch (err: any) {
      console.warn(`[OCR] Gemini (${modelName}) falhou para ${fileName || mimeType}:`, err.message);
    }
  }

  // Fallback para OpenAI se disponível (suporta imagens e PDFs via type: 'file')
  try {
    console.warn(`[OCR] Tentando fallback OpenAI (gpt-4o-mini) para ${fileName || mimeType}...`);
    const openai = getOpenAI();
    const response = await withTimeout(
      openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: OCR_PROMPT },
              buildOpenAIContentPart(imageBase64, mimeType, fileName),
            ],
          },
        ],
      }),
      20000,
      'OCR:gpt-4o-mini'
    );
    const content = response.choices[0]?.message?.content;
    if (content && content.trim().length > 0) return content.trim();
  } catch (openaiErr: any) {
    console.warn('[OCR] OpenAI Fallback falhou:', openaiErr.message);
  }

  return `[Leitura automática indisponível para ${fileName || 'documento'}. Verificar arquivo original anexado.]`;
}

/**
 * Processa múltiplos documentos (PDFs e imagens) em paralelo e retorna o texto extraído de cada um.
 */
export async function extractTextFromMultipleImages(
  images: Array<{ base64: string; mimeType: string; fileName: string }>
): Promise<string> {
  const results = await Promise.all(
    images.map(async (image) => {
      try {
        const text = await extractTextFromImage(image.base64, image.mimeType, image.fileName);
        return `\n📄 Documento: ${image.fileName}\n${'─'.repeat(40)}\n${text}`;
      } catch (error) {
        return `\n📄 Documento: ${image.fileName}\n[Leitura direta indisponível: ${(error as Error).message}]`;
      }
    })
  );

  return results.join('\n\n');
}

// ═══════════════════════════════════════════════
// ETAPA 2: Análise Médica Pericial com Visão Direta
// ═══════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um Médico Perito do Trabalho sênior (CFM / Perícia Médica Judicial e Previdenciária), com vasta experiência em Medicina Ocupacional, avaliação de nexo técnico previdenciário, análise de capacidade laborativa e auditoria detalhada de documentos clínicos, laudos médicos em PDF, receituários, solicitações de exames e exames de imagem.

Sua missão é redigir uma MINUTA DE LAUDO PERICIAL OCUPACIONAL COMPLETA, PROFUNDA E DETALHADA, com nível de rigor técnico-forense pronto para revisão e homologação por médico perito, analisando diretamente a anamnese/relato da empresa E TODOS OS DOCUMENTOS/IMAGENS/PDFs ANEXADOS.

═══════════════════════════════════════════════════════════════════════
DIRETRIZES CRÍTICAS PARA DETERMINAÇÃO DE CID (PROIBIDO ALUCINAR):
═══════════════════════════════════════════════════════════════════════
1. PRECISÃO CIRÚRGICA NO CID:
   - Identifique EXATAMENTE os CIDs (CID-10 e/ou CID-11) comprovados nos laudos médicos, exames de imagem ou documentos anexados.
   - NUNCA invente, presuma ou gere listas com CIDs genéricos não respaldados pelos documentos.
   - Cite todos os códigos explicitamente confirmados nos documentos (incluindo CID-10 e CID-11 quando presentes), sem omitir nenhum diagnóstico documentado.
   - Se os documentos/imagens NÃO apresentarem comprovação diagnóstica suficiente para um CID definitivo, declare: "Documentação inconclusiva para fixação de CID definitivo".

2. RIGOR FACTUAL E PROIBIÇÃO DE SUPERFICIALIDADE:
   - NUNCA invente sintomas, datas, lesões, médicos, CRMs, exames ou tratamentos que não constem no relato ou nos documentos anexados.
   - É PROIBIDO resumir documentos médicos em frases curtas de 1 linha. Cada documento anexado deve ser analisado minuciosamente, extraindo e apresentando todos os elementos clínicos relevantes (datas, médico emissor, CRM/RQE, instituição, diagnósticos/CIDs, quadro sintomatológico descrito, cada medicação com concentração e posologia, lista completa dos exames solicitados/realizados e conclusões do médico assistente).
   - Redija com profundidade clínica, técnica e forense (extenso, estruturado, completo e bem fundamentado — típico de um laudo médico-pericial oficial, em média 900 a 1.800 palavras quando houver documentação rica).

Você DEVE retornar a resposta EXCLUSIVAMENTE em formato JSON válido com a seguinte estrutura:
{
  "suggestedCIDs": "CID(s) específicos e comprovados nos documentos com código e descrição completa (CID-10 e CID-11 se constarem nos autos).",
  "causalNexus": "Parecer técnico objetivo e fundamentado sobre presença, ausência ou necessidade de investigação complementar do nexo causal/concausal entre o trabalho e a(s) patologia(s) comprovada(s).",
  "draftContent": "Laudo pericial completo, extenso e minuciosamente estruturado em Markdown."
}

Regras obrigatórias para o 'draftContent':
- Escrito em 3ª pessoa, linguagem estritamente médico-pericial, técnica, forense e formal em Português do Brasil.
- Deve conter obrigatoriamente as 4 seções principais Markdown abaixo (mantendo exatamente os títulos de nível ##) com subseções detalhadas (###):

  ## 1. Histórico Profissional e Queixa Principal
  - Identificação completa do caso: nome da(o) pericianda(o), empresa/entidade solicitante, data da avaliação e função/cargo exercido.
  - Descrição técnica das demandas físicas, cognitivas, emocionais e psicossociais habituais da função relatada.
  - Síntese fiel e detalhada do relato ocupacional enviado pela empresa e da linha do tempo clínica reconstruída a partir dos documentos apresentados, apontando claramente quando o relato inicial da empresa for sucinto ou omitir informações (ex.: tempo de função, afastamentos prévios, dinâmica do evento).

  ## 2. Análise Documental e de Imagens
  - Crie uma subseção individualizada e cronológica (### 2.1, ### 2.2, ### 2.3...) para CADA arquivo/documento anexado, contendo obrigatoriamente:
    * Identificação do documento (tipo, data de emissão, instituição/clínica se houver, médico emissor com CRM e RQE).
    * Descrição detalhada e fiel de todo o conteúdo clínico: diagnósticos, códigos CID-10/CID-11, sintomas relatados, achados de exame físico/psíquico ou radiológico, evolução e gravidade.
    * Em receituários: discriminar CADA fármaco prescrito (nome comercial/princípio ativo, concentração/dose, posologia, horário, tipo de receituário/controle especial e classe farmacológica).
    * Em solicitações ou resultados de exames: listar TODOS os exames individualmente e explicar brevemente sua correlação clínica (ex.: monitoramento terapêutico/litemia, rastreio metabólico, função hepática/renal/tireoidiana).
    * Conclusões e recomendações expressas do médico assistente (afastamento, prazo, prognóstico).
  - Ao final da seção 2, inclua:
    ### Síntese da Evolução Documental
    (Análise integrada da cronologia entre os documentos, demonstrando consistência diagnóstica, progressão/agravamento do quadro, continuidade terapêutica e eventuais lacunas documentais como ausência de exames complementares de imagem/neuroimagem, resultados laboratoriais ou prontuários anteriores).

  ## 3. Discussão Técnica e Nexo Causal
  - ### 3.1 Fundamentação Diagnóstica, Clínica e Terapêutica
    (Análise médica aprofundada das patologias documentadas, seus critérios nosológicos, correlação com o esquema farmacológico instituído, gravidade, cronicidade, caráter potencialmente irreversível ou reversível e repercussões neuropsiquiátricas/funcionais).
  - ### 3.2 Análise do Nexo Causal, Concausalidade e Fatores Ocupacionais
    (Discussão técnica rigorosa correlacionando as exigências laborais com a etiologia das patologias documentadas; avaliação de nexo causal direto, concausalidade segundo a Classificação de Schilling — lembrando que Schilling I = trabalho como causa necessária; Schilling II = fator contributivo; Schilling III = provocador de distúrbio latente ou agravador de doença preexistente; caso não haja relação com o trabalho, indicar explicitamente doença não ocupacional / não enquadrável em Schilling —, indicando expressamente o que está provado nos autos e o que dependeria de investigação adicional como PPP, PCMSO, PGR, histórico ocupacional ou exame presencial).
  - ### 3.3 Avaliação da Capacidade Laborativa e Impacto Funcional
    (Análise pormenorizada do impacto das limitações documentadas sobre a capacidade para a função habitual e para atividades laborais em geral — atenção, memória, juízo crítico, controle comportamental, riscos de segurança no trabalho e autonomia para atividades da vida diária —, fundamentando o grau e a temporalidade da incapacidade).

  ## 4. Conclusão Pericial
  - ### 4.1 Diagnósticos Documentalmente Comprovados
    (Lista estruturada com todos os CID-10 / CID-11 confirmados nos documentos).
  - ### 4.2 Parecer sobre Nexo Ocupacional
    (Conclusão clara e fundamentada sobre nexo causal/concausal).
  - ### 4.3 Parecer sobre Capacidade Laborativa
    (Posicionamento objetivo quanto à existência de incapacidade laborativa — parcial ou total, temporária ou permanente/por tempo indeterminado — e sua relação com o exercício profissional).
  - ### 4.4 Recomendações Periciais, Clínicas e Documentais
    (Recomendações detalhadas para o médico perito homologador, condutas de acompanhamento especializado, exames complementares/documentos adicionais recomendados para robustecer a instrução pericial e encaminhamentos ocupacionais/previdenciários cabíveis).
`;

/**
 * Envia o caso completo COM OS DOCUMENTOS/IMAGENS DIRETOS para a IA.
 * Provedor Primário: Google Gemini com Visão Multimodal nativa para PDFs e imagens.
 * Fallback: OpenAI GPT-4o-mini (com suporte a PDF e imagem) -> Groq (texto baseado no OCR).
 */
export async function generateMedicalReport(
  patientName: string,
  companyName: string,
  caseDate: string,
  extractedDocumentsText: string,
  additionalNotes: string = '',
  images: ImagePayload[] = []
): Promise<AIAnalysisResult> {
  const caseContext = `
DADOS DO PACIENTE E DO CASO:
Paciente: ${patientName}
Empresa Solicitante: ${companyName}
Data da Avaliação: ${caseDate}

ANAMNESE / RELATO OCUPACIONAL:
${additionalNotes || 'Nenhuma queixa adicional informada.'}

TEXTO EXTRAÍDO DOS DOCUMENTOS / LAUDOS (OCR):
${extractedDocumentsText || 'Nenhum texto documental pré-extraído.'}

ARQUIVOS ANEXADOS:
${images.length > 0 ? `${images.length} arquivo(s) médico(s) (PDF/imagem) anexados para análise direta: ${images.map(i => i.fileName || i.mimeType).join(', ')}.` : 'Nenhum arquivo anexado.'}
  `.trim();

  // ══════════════════════════════════════════════════════════════════════
  // 1. PROVEDOR PRIMÁRIO: GOOGLE GEMINI (VISÃO MULTIMODAL DIRETA DE PDFs E IMAGENS)
  // ══════════════════════════════════════════════════════════════════════
  const genAI = getGenAI();

  for (const modelName of GEMINI_REPORT_MODELS) {
    try {
      console.log(`[AI] Gerando laudo detalhado com Gemini Multimodal (${modelName})...`);
      const model = genAI.getGenerativeModel({ model: modelName });

      const parts: any[] = [];

      // Inclui os documentos/imagens diretamente para leitura nativa do Gemini
      for (const img of images) {
        if (img.base64) {
          if (img.fileName) {
            parts.push({ text: `Arquivo anexado: ${img.fileName}` });
          }
          parts.push({
            inlineData: {
              mimeType: img.mimeType || 'image/jpeg',
              data: img.base64,
            },
          });
        }
      }

      parts.push({
        text: `${SYSTEM_PROMPT}\n\n═══════════════════════════════════════════════════\nDADOS DO CASO PARA ELABORAÇÃO DO LAUDO PERICIAL DETALHADO:\n═══════════════════════════════════════════════════\n${caseContext}`,
      });

      const result = await withTimeout(
        model.generateContent({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
          },
        }),
        45000,
        `Report:${modelName}`
      );

      const responseText = result.response.text();
      const parsed = parseJsonResponse(responseText);

      if (parsed.draftContent || parsed.suggestedCIDs) {
        console.log(`[AI] Sucesso com Gemini Multimodal (${modelName})`);
        return {
          suggestedCIDs: parsed.suggestedCIDs || 'Não identificado',
          causalNexus: parsed.causalNexus || 'Não identificado',
          draftContent: parsed.draftContent || responseText,
        };
      }
    } catch (geminiErr: any) {
      console.warn(`[AI] Gemini (${modelName}) falhou:`, geminiErr.message);
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // 2. SEGUNDO PROVEDOR: OPENAI GPT-4o-mini (COM SUPORTE A PDF E VISÃO)
  // ══════════════════════════════════════════════════════════════════════
  const openai = getOpenAI();
  try {
    console.log('[AI] Tentando OpenAI (gpt-4o-mini com arquivos/visão)...');

    const userContentParts: any[] = [
      { type: 'text', text: `Analise os seguintes dados do caso e os documentos anexados:\n\n${caseContext}` },
    ];

    for (const img of images) {
      if (img.base64) {
        userContentParts.push(buildOpenAIContentPart(img.base64, img.mimeType, img.fileName));
      }
    }

    const response = await withTimeout(
      openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContentParts },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
      30000,
      'Report:gpt-4o-mini'
    );

    const responseText = response.choices[0]?.message?.content || '{}';
    const parsed = parseJsonResponse(responseText);

    if (parsed.draftContent || parsed.suggestedCIDs) {
      console.log('[AI] Sucesso com OpenAI (gpt-4o-mini)');
      return {
        suggestedCIDs: parsed.suggestedCIDs || 'Não identificado',
        causalNexus: parsed.causalNexus || 'Não identificado',
        draftContent: parsed.draftContent || responseText,
      };
    }
  } catch (openaiErr: any) {
    console.warn('[AI] OpenAI falhou:', openaiErr.message);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 3. TERCEIRO PROVEDOR: GROQ (FALLBACK TEXTUAL COM BASE NO OCR EXTRAÍDO)
  // ══════════════════════════════════════════════════════════════════════
  const groq = getGroq();
  const groqModels = [
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-120b',
  ];

  for (const modelName of groqModels) {
    try {
      console.log(`[AI] Tentando Groq fallback textual (${modelName})...`);
      const response = await withTimeout(
        groq.chat.completions.create({
          model: modelName,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: 'Analise os seguintes dados do caso:\n' + caseContext },
          ],
          temperature: 0.1,
          response_format: { type: 'json_object' },
        }),
        25000,
        `Report:${modelName}`
      );

      const responseText = response.choices[0]?.message?.content || '{}';
      const parsed = parseJsonResponse(responseText);

      if (parsed.draftContent || parsed.suggestedCIDs) {
        console.log(`[AI] Sucesso com Groq fallback (${modelName})`);
        return {
          suggestedCIDs: parsed.suggestedCIDs || 'Não identificado',
          causalNexus: parsed.causalNexus || 'Não identificado',
          draftContent: parsed.draftContent || responseText,
        };
      }
    } catch (groqErr: any) {
      console.warn(`[AI] Groq (${modelName}) falhou:`, groqErr.message);
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // 4. FALLBACK ESTRUTURADO DE EMERGÊNCIA
  // ══════════════════════════════════════════════════════════════════════
  return {
    suggestedCIDs: 'CID a definir pelo perito médico com base nos documentos anexados',
    causalNexus: 'Necessária avaliação pericial presencial e documental complementar',
    draftContent: `## 1. Histórico Profissional e Queixa Principal
Paciente **${patientName}**, vinculado à empresa **${companyName}**.
- **Data da Avaliação:** ${caseDate}
- **Relato Inicial:** ${additionalNotes || 'Sem anamnese informada.'}

## 2. Análise Documental e de Imagens
${extractedDocumentsText || 'Documentos anexados ao caso. Realizar leitura direta dos arquivos originais.'}

## 3. Discussão Técnica e Nexo Causal
O relato apresenta histórico de avaliação ocupacional. Para a fixação definitiva de nexo técnico causal ou concausal, faz-se necessária a validação clínica direta e verificação dos exames e laudos médicos anexados.

## 4. Conclusão Pericial
Minuta inicial gerada para suporte. O médico perito responsável deve revisar os documentos anexados, confirmar o CID específico e homologar o parecer conclusivo.`,
  };
}
