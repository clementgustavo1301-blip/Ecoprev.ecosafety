import crypto from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { pdflibAddPlaceholder } from '@signpdf/placeholder-pdf-lib';
import { SignPdf } from '@signpdf/signpdf';
import { P12Signer } from '@signpdf/signer-p12';
import QRCode from 'qrcode';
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
const COLOR_SEAL_BG = rgb(248 / 255, 251 / 255, 255 / 255); // #F8FBFF
const COLOR_SEAL_PANEL = rgb(241 / 255, 246 / 255, 254 / 255); // #F1F6FE
const COLOR_SEAL_HEADER = rgb(21 / 255, 94 / 255, 153 / 255); // #155E99
const COLOR_SEAL_BORDER = rgb(198 / 255, 220 / 255, 245 / 255); // #C6DCF5
const COLOR_SEAL_DIVIDER = rgb(224 / 255, 235 / 255, 248 / 255); // #E0EBF8
const COLOR_SEAL_CHIP = rgb(230 / 255, 240 / 255, 255 / 255); // #E6F0FF
const COLOR_EMERALD = rgb(16 / 255, 163 / 255, 127 / 255); // #10A37F
const COLOR_WHITE = rgb(1, 1, 1);
const COLOR_LIGHT_ICE = rgb(208 / 255, 228 / 255, 255 / 255); // #D0E4FF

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
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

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

  // ── 4. Bloco Executivo de Assinatura Digital A1 (Carimbo + Card ICP-Brasil + QR Code) ──
  const cardHeight = 128;
  const headerBandH = 23;
  const signatureBlockHeight = 56 + cardHeight;
  ensureSpace(signatureBlockHeight + 12);
  y -= 16;

  // Linha elegante de assinatura do médico
  const sigLineW = 200;
  const sigLineX = MARGIN_LEFT + (CONTENT_WIDTH - sigLineW) / 2;
  page.drawLine({
    start: { x: sigLineX, y },
    end: { x: sigLineX + sigLineW, y },
    thickness: 0.9,
    color: COLOR_ECO_BLUE,
  });
  y -= 14;

  const docNameClean = sanitizeWinAnsi(input.doctorName);
  const docNameW = fontBold.widthOfTextAtSize(docNameClean, 10.8);
  page.drawText(docNameClean, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - docNameW) / 2,
    y,
    size: 10.8,
    font: fontBold,
    color: COLOR_TEXT_MAIN,
  });
  y -= 12;

  const cleanCrmLabel = /^crm\b/i.test(input.doctorCrm.trim())
    ? input.doctorCrm.trim()
    : `CRM: ${input.doctorCrm.trim()}`;
  const crmLine = sanitizeWinAnsi(
    `${cleanCrmLabel}${input.doctorSpecialty ? `  •  ${input.doctorSpecialty}` : ''}`
  );
  const crmW = fontBold.widthOfTextAtSize(crmLine, 8.6);
  page.drawText(crmLine, {
    x: MARGIN_LEFT + (CONTENT_WIDTH - crmW) / 2,
    y,
    size: 8.6,
    font: fontBold,
    color: COLOR_ECO_BLUE,
  });
  y -= 16;

  // Card principal do Certificado Digital A1 (harmonizado com a paleta ECOCLINIC)
  const cardTopY = y;
  const cardBottomY = cardTopY - cardHeight;
  const bodyHeight = cardHeight - headerBandH;
  const qrPanelW = 98;
  const leftPanelW = CONTENT_WIDTH - qrPanelW;
  const qrPanelX = MARGIN_LEFT + leftPanelW;

  // Fundo do card + painel direito do QR Code
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: cardBottomY,
    width: CONTENT_WIDTH,
    height: cardHeight,
    color: COLOR_SEAL_BG,
    borderColor: COLOR_SEAL_BORDER,
    borderWidth: 0.9,
  });

  page.drawRectangle({
    x: qrPanelX,
    y: cardBottomY + 0.5,
    width: qrPanelW - 0.5,
    height: bodyHeight - 0.5,
    color: COLOR_SEAL_PANEL,
  });

  // Divisor vertical entre metadados e QR Code
  page.drawLine({
    start: { x: qrPanelX, y: cardBottomY },
    end: { x: qrPanelX, y: cardTopY - headerBandH },
    thickness: 0.8,
    color: COLOR_SEAL_DIVIDER,
  });

  // Faixa superior azul-marinho institucional
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: cardTopY - headerBandH,
    width: CONTENT_WIDTH,
    height: headerBandH,
    color: COLOR_SEAL_HEADER,
  });

  // Filete lateral esquerdo azul ECOCLINIC
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: cardBottomY,
    width: 3.5,
    height: bodyHeight,
    color: COLOR_ECO_BLUE,
  });

  // Emblema circular esmeralda com checkmark branco no cabeçalho
  const badgeCx = MARGIN_LEFT + 14;
  const badgeCy = cardTopY - headerBandH / 2;
  page.drawCircle({
    x: badgeCx,
    y: badgeCy,
    size: 6.2,
    color: COLOR_EMERALD,
  });
  page.drawLine({
    start: { x: badgeCx - 2.8, y: badgeCy - 0.2 },
    end: { x: badgeCx - 0.7, y: badgeCy - 2.4 },
    thickness: 1.4,
    color: COLOR_WHITE,
  });
  page.drawLine({
    start: { x: badgeCx - 0.7, y: badgeCy - 2.4 },
    end: { x: badgeCx + 3.2, y: badgeCy + 2.3 },
    thickness: 1.4,
    color: COLOR_WHITE,
  });

  // Título branco no cabeçalho
  page.drawText('DOCUMENTO ASSINADO DIGITALMENTE', {
    x: MARGIN_LEFT + 26,
    y: badgeCy - 2.8,
    size: 8.2,
    font: fontBold,
    color: COLOR_WHITE,
  });

  // Pill badge direito (ICP-BRASIL • A1) + padrão técnico
  const pillText = input.certInfo.isIcpBrasil ? 'ICP-BRASIL  •  A1' : 'CERTIFICADO A1';
  const pillTextW = fontBold.widthOfTextAtSize(pillText, 6.8);
  const pillW = pillTextW + 14;
  const pillH = 13;
  const pillX = MARGIN_LEFT + CONTENT_WIDTH - pillW - 8;
  const pillY = badgeCy - pillH / 2;

  page.drawRectangle({
    x: pillX,
    y: pillY,
    width: pillW,
    height: pillH,
    color: input.certInfo.isIcpBrasil ? COLOR_EMERALD : COLOR_BAR_DARK,
  });
  page.drawText(pillText, {
    x: pillX + 7,
    y: pillY + 4,
    size: 6.8,
    font: fontBold,
    color: COLOR_WHITE,
  });

  const stdLabel = 'PAdES / PKCS#7';
  const stdLabelW = fontRegular.widthOfTextAtSize(stdLabel, 6.8);
  page.drawText(stdLabel, {
    x: pillX - stdLabelW - 8,
    y: badgeCy - 2.4,
    size: 6.8,
    font: fontRegular,
    color: COLOR_LIGHT_ICE,
  });

  // ── Metadados Estruturados (Painel Esquerdo) ──
  const leftPadX = MARGIN_LEFT + 12;
  const leftInnerW = leftPanelW - 22;
  const col2X = leftPadX + Math.floor(leftInnerW * 0.56);

  // Limpa sufixo ":CPF" do CN para não duplicar o CPF na exibição
  const cleanHolderName = sanitizeWinAnsi(
    input.certInfo.subjectCn.replace(/:\d{11,14}$/, '').trim()
  );
  const formattedCpf = formatCpf(input.certInfo.subjectCpf);
  const formattedDateBr = input.signedAt.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  // Linha 1: Titular + CPF
  let cy = cardTopY - headerBandH - 12;
  page.drawText('TITULAR DO CERTIFICADO DIGITAL', {
    x: leftPadX,
    y: cy,
    size: 6,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  cy -= 10.5;

  const holderDisplay = wrapText(
    cleanHolderName,
    fontBold,
    8.5,
    formattedCpf ? leftInnerW - 96 : leftInnerW
  )[0] || cleanHolderName;
  page.drawText(holderDisplay, {
    x: leftPadX,
    y: cy,
    size: 8.5,
    font: fontBold,
    color: COLOR_TEXT_MAIN,
  });

  if (formattedCpf) {
    const cpfBadgeText = `CPF ${formattedCpf}`;
    const holderW = fontBold.widthOfTextAtSize(holderDisplay, 8.5);
    const cpfX = Math.min(leftPadX + holderW + 8, leftPadX + leftInnerW - 86);
    page.drawText(cpfBadgeText, {
      x: cpfX,
      y: cy + 0.3,
      size: 7.6,
      font: fontBold,
      color: COLOR_ECO_BLUE,
    });
  }

  // Divisor horizontal sutil 1
  cy -= 6;
  page.drawLine({
    start: { x: leftPadX, y: cy },
    end: { x: qrPanelX - 10, y: cy },
    thickness: 0.6,
    color: COLOR_SEAL_DIVIDER,
  });

  // Linha 2: Emissor (AC) | Data e Hora
  cy -= 9.5;
  page.drawText('AUTORIDADE CERTIFICADORA (EMISSOR)', {
    x: leftPadX,
    y: cy,
    size: 6,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  page.drawText('DATA E HORA (HORÁRIO DE BRASÍLIA)', {
    x: col2X,
    y: cy,
    size: 6,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  cy -= 9.5;

  const issuerDisplay = wrapText(input.certInfo.issuerCn, fontBold, 7.8, col2X - leftPadX - 8)[0] || '';
  page.drawText(issuerDisplay, {
    x: leftPadX,
    y: cy,
    size: 7.8,
    font: fontBold,
    color: COLOR_TEXT_BODY,
  });
  page.drawText(sanitizeWinAnsi(formattedDateBr.replace(',', ' às')), {
    x: col2X,
    y: cy,
    size: 7.8,
    font: fontBold,
    color: COLOR_TEXT_BODY,
  });

  // Linha 3: Número de Série | Código de Verificação (Chip azul)
  cy -= 12.5;
  page.drawText('NÚMERO DE SÉRIE DO CERTIFICADO', {
    x: leftPadX,
    y: cy,
    size: 6,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  page.drawText('CÓDIGO DE VERIFICAÇÃO', {
    x: col2X,
    y: cy,
    size: 6,
    font: fontBold,
    color: COLOR_TEXT_MUTED,
  });
  cy -= 10;

  page.drawText(sanitizeWinAnsi(input.certInfo.serialNumber.slice(0, 32)), {
    x: leftPadX,
    y: cy,
    size: 7.3,
    font: fontMono,
    color: COLOR_TEXT_BODY,
  });

  const codeText = sanitizeWinAnsi(input.signatureCode);
  const codeW = fontMonoBold.widthOfTextAtSize(codeText, 7.6);
  page.drawRectangle({
    x: col2X - 2,
    y: cy - 3,
    width: codeW + 10,
    height: 12.5,
    color: COLOR_SEAL_CHIP,
    borderColor: COLOR_SEAL_BORDER,
    borderWidth: 0.6,
  });
  page.drawText(codeText, {
    x: col2X + 3,
    y: cy + 0.4,
    size: 7.6,
    font: fontMonoBold,
    color: COLOR_ECO_BLUE,
  });

  // Divisor horizontal sutil 2
  cy -= 7.5;
  page.drawLine({
    start: { x: leftPadX, y: cy },
    end: { x: qrPanelX - 10, y: cy },
    thickness: 0.6,
    color: COLOR_SEAL_DIVIDER,
  });

  // Linha 4: Impressão Digital SHA-256 + Base Legal
  cy -= 8.5;
  page.drawText(sanitizeWinAnsi(`SHA-256: ${input.certInfo.thumbprintSha256}`), {
    x: leftPadX,
    y: cy,
    size: 5.8,
    font: fontMono,
    color: COLOR_TEXT_MUTED,
  });
  cy -= 8.5;
  page.drawText(
    sanitizeWinAnsi(
      'Validade jurídica conforme MP nº 2.200-2/2001 e Lei nº 14.063/2020 • Verifique em validar.iti.gov.br'
    ),
    {
      x: leftPadX,
      y: cy,
      size: 6.1,
      font: fontOblique,
      color: COLOR_TEXT_MUTED,
    }
  );

  // ── QR Code Real de Verificação (Painel Direito) ──
  const qrTargetUrl =
    input.verificationUrl || `https://validar.iti.gov.br/?codigo=${input.signatureCode}`;
  const qrPngBuffer = await QRCode.toBuffer(qrTargetUrl, {
    type: 'png',
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F2942',
      light: '#FFFFFF',
    },
  });
  const qrImage = await pdfDoc.embedPng(qrPngBuffer);

  const qrFrameSize = 68;
  const qrFrameX = qrPanelX + (qrPanelW - qrFrameSize) / 2;
  const qrFrameY = cardBottomY + 25;

  page.drawRectangle({
    x: qrFrameX,
    y: qrFrameY,
    width: qrFrameSize,
    height: qrFrameSize,
    color: COLOR_WHITE,
    borderColor: COLOR_SEAL_BORDER,
    borderWidth: 0.8,
  });
  page.drawImage(qrImage, {
    x: qrFrameX + 3,
    y: qrFrameY + 3,
    width: qrFrameSize - 6,
    height: qrFrameSize - 6,
  });

  const qrTitle = 'VALIDAR LAUDO';
  const qrTitleW = fontBold.widthOfTextAtSize(qrTitle, 6.2);
  page.drawText(qrTitle, {
    x: qrPanelX + (qrPanelW - qrTitleW) / 2,
    y: cardBottomY + 14.5,
    size: 6.2,
    font: fontBold,
    color: COLOR_ECO_BLUE,
  });

  const qrSub = 'Escaneie com a câmera';
  const qrSubW = fontRegular.widthOfTextAtSize(qrSub, 5.6);
  page.drawText(qrSub, {
    x: qrPanelX + (qrPanelW - qrSubW) / 2,
    y: cardBottomY + 7,
    size: 5.6,
    font: fontRegular,
    color: COLOR_TEXT_MUTED,
  });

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
