import crypto from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { pdflibAddPlaceholder } from '@signpdf/placeholder-pdf-lib';
import { SignPdf } from '@signpdf/signpdf';
import { P12Signer } from '@signpdf/signer-p12';
import { ParsedA1Certificate, formatCpf } from './certificate';

// 1 mm = 2.83464567 PDF points (72 pt / 25.4 mm)
const MM = 72 / 25.4;
const PAGE_WIDTH = 210 * MM; // 595.28 pt
const PAGE_HEIGHT = 297 * MM; // 841.89 pt

const MARGIN_LEFT = 18 * MM;
const MARGIN_RIGHT = 18 * MM;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const TOP_SAFE_Y = PAGE_HEIGHT - 32 * MM; // Clears top ECOCLINIC bars + logo
const BOTTOM_SAFE_Y = 33 * MM; // Clears bottom ECOCLINIC contact + bars

const COLOR_BAR_DARK = rgb(108 / 255, 161 / 255, 255 / 255); // #6CA1FF
const COLOR_BAR_MID = rgb(153 / 255, 190 / 255, 255 / 255); // #99BEFF
const COLOR_BAR_LIGHT = rgb(213 / 255, 228 / 255, 255 / 255); // #D5E4FF
const COLOR_ECO_BLUE = rgb(27 / 255, 114 / 255, 184 / 255); // #1B72B8
const COLOR_ECO_DARK = rgb(22 / 255, 78 / 255, 125 / 255); // #164E7D
const COLOR_META_BG = rgb(244 / 255, 248 / 255, 255 / 255); // #F4F8FF
const COLOR_META_BORDER = rgb(220 / 255, 231 / 255, 247 / 255); // #DCE7F7
const COLOR_TEXT_MAIN = rgb(15 / 255, 23 / 255, 42 / 255); // #0F172A
const COLOR_TEXT_BODY = rgb(30 / 255, 41 / 255, 59 / 255); // #1E293B
const COLOR_TEXT_MUTED = rgb(71 / 255, 85 / 255, 105 / 255); // #475569
const COLOR_SEAL_BG = rgb(240 / 255, 253 / 255, 244 / 255); // #F0FDF4
const COLOR_SEAL_BORDER = rgb(16 / 255, 163 / 255, 127 / 255); // #10A37F
const COLOR_SEAL_DARK = rgb(6 / 255, 95 / 255, 70 / 255); // #065F46

interface RawLetterheadPngs {
  logo: Buffer;
  watermark: Buffer;
  contact: Buffer;
}

let cachedPngs: RawLetterheadPngs | null = null;

function loadLetterheadPngs(): RawLetterheadPngs {
  if (cachedPngs) return cachedPngs;
  cachedPngs = {
    logo: readFileSync(join(process.cwd(), 'public', 'letterhead', 'ecoclinic-logo.png')),
    watermark: readFileSync(join(process.cwd(), 'public', 'letterhead', 'ecoclinic-watermark.png')),
    contact: readFileSync(join(process.cwd(), 'public', 'letterhead', 'ecoclinic-contact.png')),
  };
  return cachedPngs;
}

/**
 * Converte caracteres Unicode fora da tabela WinAnsi (Helvetica padrão do PDF)
 * preservando integralmente toda a acentuação do Português (á, é, í, ó, ú, ã, õ, ç, – , —, •).
 */
function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2022]/g, '');
}

function drawRoundedRightBar(
  page: PDFPage,
  topFromTopMm: number,
  heightMm: number,
  widthMm: number,
  color: ReturnType<typeof rgb>
) {
  const h = heightMm * MM;
  const r = h / 2;
  const w = widthMm * MM;
  const yBottom = PAGE_HEIGHT - (topFromTopMm + heightMm) * MM;

  page.drawRectangle({
    x: 0,
    y: yBottom,
    width: Math.max(0, w - r),
    height: h,
    color,
  });
  page.drawCircle({
    x: Math.max(0, w - r),
    y: yBottom + r,
    size: r,
    color,
  });
}

function drawRoundedLeftBar(
  page: PDFPage,
  bottomFromBottomMm: number,
  heightMm: number,
  widthMm: number,
  color: ReturnType<typeof rgb>
) {
  const h = heightMm * MM;
  const r = h / 2;
  const w = widthMm * MM;
  const xStart = PAGE_WIDTH - w;
  const yBottom = bottomFromBottomMm * MM;

  page.drawRectangle({
    x: xStart + r,
    y: yBottom,
    width: Math.max(0, w - r),
    height: h,
    color,
  });
  page.drawCircle({
    x: xStart + r,
    y: yBottom + r,
    size: r,
    color,
  });
}

function drawEcoclinicLetterhead(
  page: PDFPage,
  images: { logo: PDFImage; watermark: PDFImage; contact: PDFImage }
) {
  // 1. Center official watermark
  page.drawImage(images.watermark, {
    x: 31.8 * MM,
    y: PAGE_HEIGHT - (83.4 + 130.2) * MM,
    width: 146.4 * MM,
    height: 130.2 * MM,
    opacity: 0.03,
  });

  // 2. Top-left 3 rounded blue bars (exact official ECOCLINIC colors)
  drawRoundedRightBar(page, 0, 7.6, 133.5, COLOR_BAR_DARK);
  drawRoundedRightBar(page, 7.6, 7.8, 113.4, COLOR_BAR_MID);
  drawRoundedRightBar(page, 15.4, 7.8, 96.4, COLOR_BAR_LIGHT);

  // 3. Top-right official ECOCLINIC logo
  page.drawImage(images.logo, {
    x: 166.0 * MM,
    y: PAGE_HEIGHT - (5.6 + 17.6) * MM,
    width: 34.2 * MM,
    height: 17.6 * MM,
  });

  // 4. Bottom-left official contact block
  page.drawImage(images.contact, {
    x: 1.5 * MM,
    y: PAGE_HEIGHT - (270.0 + 12.3) * MM,
    width: 52.2 * MM,
    height: 12.3 * MM,
  });

  // 5. Bottom-right 2 rounded blue bars + full-width bottom bar
  drawRoundedLeftBar(page, 15.6, 7.8, 76.9, COLOR_BAR_LIGHT);
  drawRoundedLeftBar(page, 7.8, 7.8, 93.9, COLOR_BAR_MID);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: 7.8 * MM,
    color: COLOR_BAR_DARK,
  });
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = sanitizeWinAnsi(text).trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Quebra palavra muito longa se exceder a largura da linha
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface TextSegment {
  text: string;
  bold: boolean;
}

function parseBoldSegments(line: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: line.slice(lastIndex, match.index), bold: false });
    }
    segments.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), bold: false });
  }
  return segments.length > 0 ? segments : [{ text: line, bold: false }];
}

interface RichWord {
  text: string;
  bold: boolean;
}

function wrapRichLine(
  rawText: string,
  fontRegular: PDFFont,
  fontBold: PDFFont,
  size: number,
  maxWidth: number
): RichWord[][] {
  const segments = parseBoldSegments(sanitizeWinAnsi(rawText));
  const words: RichWord[] = [];

  for (const seg of segments) {
    const parts = seg.text.split(/\s+/).filter(Boolean);
    for (const p of parts) {
      words.push({ text: p, bold: seg.bold });
    }
  }

  const lines: RichWord[][] = [];
  let currentLine: RichWord[] = [];
  let currentWidth = 0;
  const spaceWidth = fontRegular.widthOfTextAtSize(' ', size);

  for (const w of words) {
    const font = w.bold ? fontBold : fontRegular;
    const wWidth = font.widthOfTextAtSize(w.text, size);
    const addedWidth = currentLine.length > 0 ? spaceWidth + wWidth : wWidth;

    if (currentWidth + addedWidth <= maxWidth || currentLine.length === 0) {
      currentLine.push(w);
      currentWidth += addedWidth;
    } else {
      lines.push(currentLine);
      currentLine = [w];
      currentWidth = wWidth;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);
  return lines;
}

export interface SignedReportPdfInput {
  caseId: string;
  patientName: string;
  partnerName: string;
  analysisDate: string;
  suggestedCIDs: string;
  finalContent: string;
  doctorName: string;
  doctorCrm: string;
  doctorSpecialty?: string | null;
  signedAt: Date;
  signatureCode: string;
  verificationUrl?: string;
  certInfo: ParsedA1Certificate;
  pfxBuffer: Buffer;
  pfxPassword: string;
}

export interface SignedReportPdfResult {
  signedPdfBuffer: Buffer;
  signatureHash: string;
}

/**
 * Gera um PDF A4 oficial no papel timbrado da ECOCLINIC e aplica assinatura digital
 * criptográfica PAdES (PKCS#7 / CMS embutida no PDF) usando o Certificado Digital A1 (.pfx/.p12).
 */
export async function generateAndSignReportPdf(
  input: SignedReportPdfInput
): Promise<SignedReportPdfResult> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Laudo Pericial Ocupacional - ${sanitizeWinAnsi(input.patientName)}`);
  pdfDoc.setAuthor(sanitizeWinAnsi(`${input.doctorName} (${input.doctorCrm})`));
  pdfDoc.setSubject('Parecer Técnico Médico-Pericial — Assinado Digitalmente com Certificado A1');
  pdfDoc.setProducer('EcoPrev / Ecoclinic Medicina do Trabalho');
  pdfDoc.setCreator('EcoPrev Assinatura Digital A1 (PAdES)');
  pdfDoc.setCreationDate(input.signedAt);
  pdfDoc.setModificationDate(input.signedAt);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const rawPngs = loadLetterheadPngs();
  const images = {
    logo: await pdfDoc.embedPng(rawPngs.logo),
    watermark: await pdfDoc.embedPng(rawPngs.watermark),
    contact: await pdfDoc.embedPng(rawPngs.contact),
  };

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  pages.push(page);
  drawEcoclinicLetterhead(page, images);
  let y = TOP_SAFE_Y;

  const ensureSpace = (neededPt: number) => {
    if (y - neededPt < BOTTOM_SAFE_Y) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      pages.push(page);
      drawEcoclinicLetterhead(page, images);
      y = TOP_SAFE_Y;
    }
  };

  // ── 1. Cabeçalho do Documento ──
  const titleText = 'PARECER TÉCNICO MÉDICO-PERICIAL';
  const titleSize = 13.5;
  const titleWidth = fontBold.widthOfTextAtSize(titleText, titleSize);
  page.drawText(titleText, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - titleWidth) / 2,
    y,
    size: titleSize,
    font: fontBold,
    color: COLOR_ECO_BLUE,
  });
  y -= 15;

  const protocolCode = input.caseId.slice(-8).toUpperCase();
  const subtitleText = sanitizeWinAnsi(
    `PROTOCOLO ELETRÔNICO #${protocolCode}  •  EMISSÃO: ${input.analysisDate}`
  );
  const subSize = 8.5;
  const subWidth = fontBold.widthOfTextAtSize(subtitleText, subSize);
  page.drawText(subtitleText, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - subWidth) / 2,
    y,
    size: subSize,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  y -= 10;

  page.drawLine({
    start: { x: MARGIN_LEFT, y },
    end: { x: PAGE_WIDTH - MARGIN_RIGHT, y },
    thickness: 1.2,
    color: COLOR_BAR_LIGHT,
  });
  y -= 14;

  // ── 2. Quadro de Metadados (Paciente / Empresa / CIDs) ──
  const colHalfW = (CONTENT_WIDTH - 24) / 2;
  const patientLines = wrapText(input.patientName, fontBold, 9.5, colHalfW);
  const partnerLines = wrapText(input.partnerName || 'Não informada', fontBold, 9.5, colHalfW);
  const cidLines = wrapText(input.suggestedCIDs || 'Não especificado', fontBold, 9, CONTENT_WIDTH - 24);

  const topRowLines = Math.max(patientLines.length, partnerLines.length, 1);
  const metaHeight = 14 + topRowLines * 12 + 12 + 12 + cidLines.length * 11.5 + 10;

  ensureSpace(metaHeight + 8);
  const metaBottomY = y - metaHeight;

  page.drawRectangle({
    x: MARGIN_LEFT,
    y: metaBottomY,
    width: CONTENT_WIDTH,
    height: metaHeight,
    color: COLOR_META_BG,
    borderColor: COLOR_META_BORDER,
    borderWidth: 0.8,
  });
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: metaBottomY,
    width: 3.5,
    height: metaHeight,
    color: COLOR_ECO_BLUE,
  });

  let my = y - 12;
  page.drawText('PACIENTE AVALIADO(A)', {
    x: MARGIN_LEFT + 12,
    y: my,
    size: 7,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  page.drawText('EMPRESA / SOLICITANTE', {
    x: MARGIN_LEFT + 12 + colHalfW + 10,
    y: my,
    size: 7,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  my -= 11;

  for (let i = 0; i < topRowLines; i++) {
    if (patientLines[i]) {
      page.drawText(patientLines[i], {
        x: MARGIN_LEFT + 12,
        y: my,
        size: 9.5,
        font: fontBold,
        color: COLOR_TEXT_MAIN,
      });
    }
    if (partnerLines[i]) {
      page.drawText(partnerLines[i], {
        x: MARGIN_LEFT + 12 + colHalfW + 10,
        y: my,
        size: 9.5,
        font: fontBold,
        color: COLOR_TEXT_MAIN,
      });
    }
    my -= 12;
  }

  my -= 2;
  page.drawLine({
    start: { x: MARGIN_LEFT + 12, y: my + 6 },
    end: { x: PAGE_WIDTH - MARGIN_RIGHT - 10, y: my + 6 },
    thickness: 0.6,
    color: COLOR_META_BORDER,
  });

  my -= 4;
  page.drawText('CID(S) IDENTIFICADOS', {
    x: MARGIN_LEFT + 12,
    y: my,
    size: 7,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  my -= 11;

  for (const cl of cidLines) {
    page.drawText(cl, {
      x: MARGIN_LEFT + 12,
      y: my,
      size: 9,
      font: fontBold,
      color: COLOR_ECO_BLUE,
    });
    my -= 11.5;
  }

  y = metaBottomY - 16;

  // ── 3. Renderização do Conteúdo Markdown do Laudo ──
  const drawRichParagraph = (
    text: string,
    opts: {
      size?: number;
      lineHeight?: number;
      indent?: number;
      bullet?: string;
      color?: ReturnType<typeof rgb>;
      italic?: boolean;
      extraBottom?: number;
    } = {}
  ) => {
    const size = opts.size ?? 9.5;
    const lineHeight = opts.lineHeight ?? 13.8;
    const indent = opts.indent ?? 0;
    const color = opts.color ?? COLOR_TEXT_BODY;
    const availW = CONTENT_WIDTH - indent;
    const wrapped = wrapRichLine(text, opts.italic ? fontOblique : fontRegular, fontBold, size, availW);
    const spaceW = fontRegular.widthOfTextAtSize(' ', size);

    for (let li = 0; li < wrapped.length; li++) {
      ensureSpace(lineHeight + 2);
      const lineWords = wrapped[li];
      let x = MARGIN_LEFT + indent;

      if (li === 0 && opts.bullet) {
        page.drawText(sanitizeWinAnsi(opts.bullet), {
          x: MARGIN_LEFT + Math.max(0, indent - 11),
          y,
          size,
          font: fontBold,
          color: COLOR_ECO_BLUE,
        });
      }

      for (let wi = 0; wi < lineWords.length; wi++) {
        const w = lineWords[wi];
        const f = w.bold ? fontBold : opts.italic ? fontOblique : fontRegular;
        page.drawText(w.text, {
          x,
          y,
          size,
          font: f,
          color: w.bold ? COLOR_TEXT_MAIN : color,
        });
        x += f.widthOfTextAtSize(w.text, size) + spaceW;
      }
      y -= lineHeight;
    }
    y -= opts.extraBottom ?? 4;
  };

  const mdLines = (input.finalContent || '').replace(/\r\n/g, '\n').split('\n');
  for (const rawLine of mdLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y -= 4;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      ensureSpace(10);
      page.drawLine({
        start: { x: MARGIN_LEFT, y: y + 2 },
        end: { x: PAGE_WIDTH - MARGIN_RIGHT, y: y + 2 },
        thickness: 0.7,
        color: COLOR_BAR_LIGHT,
      });
      y -= 8;
      continue;
    }

    // H1 / H2
    if (/^#{1,2}\s+/.test(trimmed)) {
      const heading = sanitizeWinAnsi(trimmed.replace(/^#{1,2}\s+/, '').replace(/\*\*/g, '')).toUpperCase();
      ensureSpace(34);
      y -= 6;
      const hLines = wrapText(heading, fontBold, 10.2, CONTENT_WIDTH);
      for (const hl of hLines) {
        page.drawText(hl, {
          x: MARGIN_LEFT,
          y,
          size: 10.2,
          font: fontBold,
          color: COLOR_ECO_BLUE,
        });
        y -= 13;
      }
      page.drawLine({
        start: { x: MARGIN_LEFT, y: y + 9 },
        end: { x: PAGE_WIDTH - MARGIN_RIGHT, y: y + 9 },
        thickness: 0.9,
        color: COLOR_BAR_LIGHT,
      });
      y -= 4;
      continue;
    }

    // H3 / H4
    if (/^#{3,4}\s+/.test(trimmed)) {
      const sub = sanitizeWinAnsi(trimmed.replace(/^#{3,4}\s+/, '').replace(/\*\*/g, ''));
      ensureSpace(24);
      y -= 3;
      const sLines = wrapText(sub, fontBold, 9.6, CONTENT_WIDTH);
      for (const sl of sLines) {
        page.drawText(sl, {
          x: MARGIN_LEFT,
          y,
          size: 9.6,
          font: fontBold,
          color: COLOR_ECO_DARK,
        });
        y -= 12.5;
      }
      y -= 2;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteText = trimmed.replace(/^>\s*/, '');
      drawRichParagraph(quoteText, {
        size: 9,
        lineHeight: 13,
        indent: 12,
        italic: true,
        color: COLOR_TEXT_MUTED,
        extraBottom: 3,
      });
      continue;
    }

    // Bullet list
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)/);
    if (bulletMatch) {
      drawRichParagraph(bulletMatch[1], {
        size: 9.3,
        lineHeight: 13.5,
        indent: 14,
        bullet: '•',
        extraBottom: 3,
      });
      continue;
    }

    // Numbered list
    const numMatch = trimmed.match(/^(\d+[.)])\s+(.+)/);
    if (numMatch) {
      drawRichParagraph(numMatch[2], {
        size: 9.3,
        lineHeight: 13.5,
        indent: 18,
        bullet: numMatch[1],
        extraBottom: 3,
      });
      continue;
    }

    // Regular paragraph
    drawRichParagraph(trimmed, {
      size: 9.5,
      lineHeight: 14,
      extraBottom: 5,
    });
  }

  // ── 4. Bloco de Assinatura Digital A1 (Carimbo Profissional + Metadados ICP-Brasil) ──
  const signatureBlockHeight = 148;
  ensureSpace(signatureBlockHeight + 10);
  y -= 14;

  // Linha de assinatura do médico
  const sigLineW = 210;
  const sigLineX = MARGIN_LEFT + (CONTENT_WIDTH - sigLineW) / 2;
  page.drawLine({
    start: { x: sigLineX, y },
    end: { x: sigLineX + sigLineW, y },
    thickness: 1,
    color: COLOR_TEXT_MAIN,
  });
  y -= 14;

  const docNameClean = sanitizeWinAnsi(input.doctorName);
  const docNameW = fontBold.widthOfTextAtSize(docNameClean, 10.5);
  page.drawText(docNameClean, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - docNameW) / 2,
    y,
    size: 10.5,
    font: fontBold,
    color: COLOR_TEXT_MAIN,
  });
  y -= 12;

  const crmLine = sanitizeWinAnsi(
    `CRM: ${input.doctorCrm}${input.doctorSpecialty ? `  •  ${input.doctorSpecialty}` : ''}`
  );
  const crmW = fontBold.widthOfTextAtSize(crmLine, 8.8);
  page.drawText(crmLine, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - crmW) / 2,
    y,
    size: 8.8,
    font: fontBold,
    color: COLOR_ECO_BLUE,
  });
  y -= 18;

  // Caixa verde-esmeralda do Selo Criptográfico A1
  const sealHeight = 86;
  const sealBottomY = y - sealHeight;
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: sealBottomY,
    width: CONTENT_WIDTH,
    height: sealHeight,
    color: COLOR_SEAL_BG,
    borderColor: COLOR_SEAL_BORDER,
    borderWidth: 1,
  });

  let sy = y - 13;
  const sealHeader = input.certInfo.isIcpBrasil
    ? 'DOCUMENTO ASSINADO DIGITALMENTE — CERTIFICADO A1 ICP-BRASIL (PAdES / PKCS#7)'
    : 'DOCUMENTO ASSINADO DIGITALMENTE — CERTIFICADO DIGITAL A1 (PAdES / PKCS#7)';
  page.drawText(sanitizeWinAnsi(sealHeader), {
    x: MARGIN_LEFT + 10,
    y: sy,
    size: 8,
    font: fontBold,
    color: COLOR_SEAL_DARK,
  });
  sy -= 12;

  const formattedDateBr = input.signedAt.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const formattedCpf = formatCpf(input.certInfo.subjectCpf);
  const sealLines = [
    `Titular do Certificado: ${input.certInfo.subjectCn}${formattedCpf ? ` (CPF: ${formattedCpf})` : ''}`,
    `Autoridade Certificadora (Emissor): ${input.certInfo.issuerCn}  |  Série: ${input.certInfo.serialNumber.slice(0, 28)}`,
    `Data/Hora da Assinatura: ${formattedDateBr} (Horário de Brasília)  |  Código de Verificação: ${input.signatureCode}`,
    `Impressão Digital (SHA-256 Cert): ${input.certInfo.thumbprintSha256}`,
    input.verificationUrl
      ? `Autenticidade verificável em: ${input.verificationUrl} (e via Adobe Reader / validar.iti.gov.br)`
      : 'Assinatura PAdES embutida verificável via Adobe Acrobat Reader ou Portal ITI (validar.iti.gov.br).',
  ];

  for (const sl of sealLines) {
    const truncated = sanitizeWinAnsi(sl);
    const wrappedSeal = wrapText(truncated, fontRegular, 7.2, CONTENT_WIDTH - 20);
    page.drawText(wrappedSeal[0] || '', {
      x: MARGIN_LEFT + 10,
      y: sy,
      size: 7.2,
      font: fontRegular,
      color: COLOR_TEXT_BODY,
    });
    sy -= 11;
  }

  // ── 5. Numeração de páginas em todas as folhas ──
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    const label = sanitizeWinAnsi(`Página ${i + 1} de ${totalPages}`);
    const w = fontRegular.widthOfTextAtSize(label, 7.5);
    pages[i].drawText(label, {
      x: PAGE_WIDTH - MARGIN_RIGHT - w,
      y: 25.5 * MM,
      size: 7.5,
      font: fontRegular,
      color: COLOR_TEXT_MUTED,
    });
  }

  // ── 6. Adicionar placeholder PAdES e assinar criptograficamente com o .pfx A1 ──
  pdflibAddPlaceholder({
    pdfDoc,
    reason: sanitizeWinAnsi(
      `Homologação de Laudo Pericial Ocupacional - Protocolo #${protocolCode} - Código ${input.signatureCode}`
    ),
    contactInfo: sanitizeWinAnsi(`CRM ${input.doctorCrm} - ecoclinic.atendimento@gmail.com`),
    name: sanitizeWinAnsi(input.certInfo.subjectCn || input.doctorName),
    location: sanitizeWinAnsi('Mossoró/RN - Brasil'),
    signatureLength: 16384,
  });

  // useObjectStreams: false é OBRIGATÓRIO para compatibilidade PAdES / @signpdf
  const pdfWithPlaceholderBytes = await pdfDoc.save({ useObjectStreams: false });
  const pdfBuffer = Buffer.from(pdfWithPlaceholderBytes);

  const signer = new P12Signer(input.pfxBuffer, {
    passphrase: input.pfxPassword,
  });
  const signPdf = new SignPdf();
  const signedPdfBuffer = await signPdf.sign(pdfBuffer, signer);

  const signatureHash = crypto.createHash('sha256').update(signedPdfBuffer).digest('hex');

  return {
    signedPdfBuffer,
    signatureHash,
  };
}
