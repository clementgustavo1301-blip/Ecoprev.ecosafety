import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

function escapeHtml(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildLetterheadSvg(): string {
  // Exact A4 (210mm x 297mm) ECOCLINIC - Medicina do Trabalho letterhead in crisp vector SVG
  // Transparent content zone (y: 28mm..268mm) so it stamps cleanly over every PDF page without hiding text
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm">
  <defs>
    <style>
      .eco-title { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-weight: 800; fill: #1B72B8; letter-spacing: 0.15px; }
      .eco-sub { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-weight: 500; fill: #247AC0; letter-spacing: 0.48px; }
      .contact-txt { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-weight: 400; fill: #1F2937; }
      .contact-bold { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-weight: 700; fill: #111827; }
    </style>
  </defs>

  <!-- TOP-LEFT 3 ROUNDED BLUE BARS -->
  <path d="M 0,0 L 133.5,0 A 7.6,7.6 0 0,1 125.9,7.6 L 0,7.6 Z" fill="#679BFF" />
  <path d="M 0,7.6 L 109.5,7.6 A 3.9,3.9 0 0,1 109.5,15.4 L 0,15.4 Z" fill="#9BBFFF" />
  <path d="M 0,15.4 L 92.5,15.4 A 3.9,3.9 0 0,1 92.5,23.2 L 0,23.2 Z" fill="#D4E4FF" />

  <!-- TOP-RIGHT ECOCLINIC LOGO MARK + WORDMARK -->
  <g transform="translate(162.5, 4.5)">
    <!-- 3-petal stylized blue mark -->
    <!-- Upper-right large tilted teardrop (above EC) -->
    <path d="M 8.6,10.3 C 6.9,6.6 7.5,2.2 10.6,0.9 C 13.5,-0.3 16.4,1.6 16.1,4.8 C 15.8,7.6 12.1,9.4 8.6,10.3 Z" fill="#1B72B8" />
    <!-- Middle-left smaller teardrop -->
    <path d="M 7.6,10.7 C 4.7,10.6 2.1,9.0 2.3,6.9 C 2.5,5.1 4.5,4.6 6.2,5.9 C 7.5,7.0 7.7,9.0 7.6,10.7 Z" fill="#1B72B8" />
    <!-- Lower-left droplet (left of ECOCLINIC) -->
    <path d="M 7.8,11.3 C 4.8,11.9 2.0,13.6 2.3,16.1 C 2.6,18.2 5.0,18.7 6.8,17.3 C 8.4,16.0 8.5,13.3 7.8,11.3 Z" fill="#1B72B8" />

    <!-- Wordmark (spans x: 9.8..37.2 => page x: 172.3..199.7mm, 10mm right margin) -->
    <text x="9.8" y="14.9" font-size="4.85" class="eco-title">ECOCLINIC</text>
    <text x="10.0" y="17.3" font-size="1.48" class="eco-sub">MEDICINA DO TRABALHO</text>
  </g>

  <!-- CENTER ULTRA-FAINT ATOM WATERMARK -->
  <g transform="translate(105, 148.5)" opacity="0.038" stroke="#4F97D8" fill="none" stroke-width="2.1">
    <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(30)" />
    <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(-30)" />
    <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(90)" />
    <circle cx="0" cy="0" r="10.5" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2.1" />
    <!-- Orbital nodes -->
    <circle cx="44" cy="-33" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
    <circle cx="-55" cy="-18" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
    <circle cx="11" cy="60" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
  </g>

  <!-- BOTTOM-LEFT CONTACT BLOCK -->
  <g transform="translate(2.5, 270.8)">
    <!-- Phone Row -->
    <circle cx="1.6" cy="1.5" r="1.45" fill="#89B4FA" />
    <path d="M 1.15,0.85 C 1.0,1.0 1.0,1.45 1.35,1.8 C 1.7,2.15 2.15,2.15 2.3,2.0 L 2.1,1.75 C 2.0,1.8 1.85,1.75 1.65,1.55 C 1.45,1.35 1.4,1.2 1.45,1.1 Z" fill="#FFFFFF" />
    <text x="4.0" y="2.35" font-size="2.35" class="contact-txt">(84) 98624-1813</text>

    <!-- Email Row -->
    <circle cx="1.6" cy="5.5" r="1.45" fill="#89B4FA" />
    <rect x="0.82" y="4.9" width="1.56" height="1.15" rx="0.18" fill="none" stroke="#FFFFFF" stroke-width="0.24" />
    <path d="M 0.88,5.0 L 1.6,5.55 L 2.32,5.0" fill="none" stroke="#FFFFFF" stroke-width="0.24" />
    <text x="4.0" y="6.35" font-size="2.35" class="contact-txt">ecoclinic.atendimento@gmail.com</text>

    <!-- Address Row -->
    <text x="0.3" y="10.4" font-size="2.35" class="contact-bold">Av. Francisco Mota, 645, Alto de S&#227;o Manoel &#8211; Mossor&#243;/RN</text>
  </g>

  <!-- BOTTOM-RIGHT 2 ROUNDED BLUE BARS + FULL-WIDTH BOTTOM BAR -->
  <path d="M 210,273.6 L 137.0,273.6 A 3.9,3.9 0 0,0 137.0,281.4 L 210,281.4 Z" fill="#D4E4FF" />
  <path d="M 210,281.4 L 120.0,281.4 A 3.9,3.9 0 0,0 120.0,289.2 L 210,289.2 Z" fill="#9BBFFF" />
  <rect x="0" y="289.2" width="210" height="7.8" fill="#679BFF" />
</svg>`.trim();
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const isPreview = searchParams.get('preview') === '1';

    const { id: caseId } = await params;
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      include: { report: true, partner: true }
    });

    if (!caseData || !caseData.report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    // Parceiros só podem baixar laudos concluídos da própria empresa
    if (user.role === 'PARTNER') {
      if (caseData.partnerId !== user.id) {
        return new NextResponse("Acesso negado: este laudo pericial pertence a outra empresa.", { status: 403 });
      }
      if (caseData.status !== 'COMPLETED') {
        return NextResponse.json({ error: "Report not completed" }, { status: 404 });
      }
    } else if (caseData.status !== 'COMPLETED' && !isPreview) {
      return NextResponse.json({ error: "Report not found or not completed" }, { status: 404 });
    }

    const isCompleted = caseData.status === 'COMPLETED';
    const letterheadSvg = buildLetterheadSvg();
    const safePatientName = escapeHtml(caseData.patientName?.trim());
    const safePartnerName = escapeHtml(caseData.partner?.name || 'Não informada');
    const safeCids = escapeHtml(caseData.report.suggestedCIDs || 'Não especificado');
    const safeDoctorName = escapeHtml(
      caseData.report.signedByDoctorName || (user.role === 'DOCTOR' ? user.name : null) || 'Médico Perito Responsável'
    );
    const safeDoctorCrm = escapeHtml(
      caseData.report.signedByDoctorCrm || (user.role === 'DOCTOR' ? user.crm : null) || ''
    );
    const protocolCode = escapeHtml(caseData.id.slice(-8).toUpperCase());
    const analysisDate = new Date(caseData.createdAt).toLocaleDateString('pt-BR');
    const signedTimestamp = caseData.report.signedAt
      ? new Date(caseData.report.signedAt).toLocaleString('pt-BR')
      : new Date().toLocaleString('pt-BR');

    const safeFileName = `Laudo_Ecoclinic_${(caseData.patientName || 'Paciente')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')}_${caseData.id.slice(-6).toUpperCase()}.pdf`;

    const serializedMarkdown = JSON.stringify(caseData.report.finalContent || '').replace(/<\/script/gi, '<\\/script');
    const serializedSvg = JSON.stringify(letterheadSvg).replace(/<\/script/gi, '<\\/script');
    const serializedFileName = JSON.stringify(safeFileName);
    const autoDownload = isCompleted && !isPreview;

    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Laudo Pericial Ocupacional - ${safePatientName}</title>
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

      :root {
        --eco-blue-dark: #1B72B8;
        --eco-blue-mid: #679BFF;
        --eco-blue-soft: #9BBFFF;
        --eco-blue-light: #D4E4FF;
        --eco-blue-bg: #F4F8FF;
        --text-main: #0F172A;
        --text-body: #1E293B;
        --text-muted: #475569;
        --border: #DCE7F7;
      }

      * {
        box-sizing: border-box;
      }

      body {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        margin: 0;
        padding: 0;
        color: var(--text-body);
        background: #E8EEF7;
      }

      /* Floating Action Bar (screen only) */
      .action-bar {
        position: sticky;
        top: 0;
        z-index: 50;
        background: rgba(15, 23, 42, 0.94);
        backdrop-filter: blur(8px);
        color: #FFFFFF;
        padding: 12px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        box-shadow: 0 4px 20px rgba(15, 23, 42, 0.2);
      }

      .action-bar-info {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 13px;
      }

      .action-bar-badge {
        background: ${isCompleted ? 'rgba(27, 114, 184, 0.25)' : 'rgba(234, 179, 8, 0.2)'};
        border: 1px solid ${isCompleted ? '#679BFF' : '#FACC15'};
        color: ${isCompleted ? '#BFD8FF' : '#FEF08A'};
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .action-bar-buttons {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .btn {
        border: none;
        border-radius: 8px;
        padding: 8px 16px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: all 0.15s ease;
        font-family: inherit;
      }

      .btn-primary {
        background: #1B72B8;
        color: #FFFFFF;
      }

      .btn-primary:hover {
        background: #155E99;
      }

      .btn-primary:disabled {
        opacity: 0.6;
        cursor: wait;
      }

      .btn-secondary {
        background: rgba(255, 255, 255, 0.1);
        color: #E2E8F0;
        border: 1px solid rgba(255, 255, 255, 0.16);
      }

      .btn-secondary:hover {
        background: rgba(255, 255, 255, 0.18);
      }

      /* Screen A4 Sheet Container */
      .sheet-stage {
        padding: 28px 16px 48px;
        display: flex;
        justify-content: center;
      }

      .a4-sheet {
        width: 210mm;
        min-height: 297mm;
        background: #FFFFFF;
        position: relative;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.16);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      /* Letterhead Visual Layers on Screen */
      .screen-header-art {
        position: relative;
        width: 100%;
        height: 29mm;
        flex-shrink: 0;
        pointer-events: none;
        user-select: none;
      }

      .screen-footer-art {
        position: relative;
        width: 100%;
        height: 29mm;
        margin-top: auto;
        flex-shrink: 0;
        pointer-events: none;
        user-select: none;
      }

      .screen-watermark {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        user-select: none;
        z-index: 0;
      }

      /* Document Body (used both in Screen Preview and cloned cleanly for Multi-Page PDF) */
      .document-body {
        position: relative;
        z-index: 1;
        padding: 4mm 18mm 8mm;
        flex: 1;
      }

      .doc-title-block {
        text-align: center;
        margin: 0 0 18px;
        padding-bottom: 12px;
        border-bottom: 2px solid var(--eco-blue-light);
      }

      .doc-title {
        font-size: 16.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--eco-blue-dark);
        margin: 0 0 4px;
      }

      .doc-protocol {
        font-size: 11px;
        color: var(--text-muted);
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .draft-notice {
        background: #FEF9C3;
        border: 1px dashed #CA8A04;
        color: #854D0E;
        border-radius: 6px;
        padding: 8px 12px;
        font-size: 11px;
        font-weight: 600;
        text-align: center;
        margin-bottom: 14px;
      }

      /* Patient & Case Metadata Box */
      .meta-box {
        background: var(--eco-blue-bg);
        border: 1px solid var(--border);
        border-left: 4px solid var(--eco-blue-dark);
        border-radius: 6px;
        padding: 13px 16px;
        margin-bottom: 18px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px 18px;
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .meta-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .meta-item.full-width {
        grid-column: 1 / -1;
        padding-top: 6px;
        border-top: 1px solid var(--border);
      }

      .meta-item .label {
        font-size: 9.5px;
        text-transform: uppercase;
        color: var(--text-muted);
        font-weight: 700;
        letter-spacing: 0.05em;
      }

      .meta-item .value {
        font-size: 12px;
        color: var(--text-main);
        font-weight: 600;
        line-height: 1.4;
      }

      .meta-item .value.cid-value {
        color: var(--eco-blue-dark);
        font-weight: 700;
      }

      /* Markdown Content Styles */
      .markdown-content {
        font-size: 12.2px;
        color: var(--text-body);
        line-height: 1.65;
      }

      .markdown-content h1,
      .markdown-content h2 {
        color: var(--eco-blue-dark);
        font-size: 13.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        margin: 18px 0 8px;
        padding-bottom: 4px;
        border-bottom: 1.5px solid var(--eco-blue-light);
        page-break-after: avoid;
        break-after: avoid;
      }

      .markdown-content h3 {
        color: #164E7D;
        font-size: 12.4px;
        font-weight: 700;
        margin: 13px 0 5px;
        page-break-after: avoid;
        break-after: avoid;
      }

      .markdown-content p {
        margin: 0 0 9px;
        text-align: justify;
      }

      .markdown-content ul,
      .markdown-content ol {
        margin: 0 0 10px;
        padding-left: 20px;
      }

      .markdown-content li {
        margin-bottom: 5px;
        text-align: justify;
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .markdown-content strong {
        color: var(--text-main);
        font-weight: 700;
      }

      .markdown-content blockquote {
        margin: 10px 0;
        padding: 8px 12px;
        background: var(--eco-blue-bg);
        border-left: 3px solid var(--eco-blue-mid);
        border-radius: 0 4px 4px 0;
        font-size: 11.5px;
        color: #334155;
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* Signature & Authentication Footer */
      .footer-signature {
        margin-top: 28px;
        padding-top: 16px;
        display: flex;
        flex-direction: column;
        align-items: center;
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .signature-line {
        width: 260px;
        border-bottom: 1.5px solid #334155;
        margin-bottom: 8px;
      }

      .signature-box {
        text-align: center;
      }

      .doctor-name {
        color: var(--text-main);
        font-size: 13.5px;
        font-weight: 700;
      }

      .doctor-crm {
        color: var(--eco-blue-dark);
        font-size: 11.5px;
        font-weight: 600;
        margin-top: 2px;
      }

      .auth-seal {
        margin-top: 14px;
        padding: 9px 18px;
        background: var(--eco-blue-bg);
        border: 1px dashed var(--eco-blue-mid);
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }

      .auth-seal svg {
        width: 20px;
        height: 20px;
        color: var(--eco-blue-dark);
        flex-shrink: 0;
      }

      .auth-seal-text {
        text-align: left;
      }

      .auth-seal-title {
        color: var(--eco-blue-dark);
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .auth-seal-date {
        color: var(--text-muted);
        font-size: 10px;
        margin-top: 1px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }

      .legal-disclaimer {
        margin-top: 14px;
        text-align: center;
        color: #64748B;
        font-size: 9.2px;
        line-height: 1.45;
        border-top: 1px solid var(--border);
        padding-top: 10px;
        width: 100%;
      }

      /* Print Support: Exact Letterhead Fixed on Every Printed A4 Page */
      .print-letterhead-fixed {
        display: none;
      }

      @page {
        size: A4 portrait;
        margin: 32mm 18mm 31mm 18mm;
      }

      @media print {
        body {
          background: #FFFFFF !important;
        }
        .action-bar,
        .screen-header-art,
        .screen-footer-art,
        .screen-watermark {
          display: none !important;
        }
        .print-letterhead-fixed {
          display: block !important;
          position: fixed;
          top: -32mm;
          left: -18mm;
          width: 210mm;
          height: 297mm;
          z-index: -1;
          pointer-events: none;
        }
        .sheet-stage {
          padding: 0 !important;
          display: block !important;
        }
        .a4-sheet {
          width: 100% !important;
          min-height: auto !important;
          box-shadow: none !important;
          overflow: visible !important;
          background: transparent !important;
        }
        .document-body {
          padding: 0 !important;
        }
      }
    </style>
  </head>
  <body>
    <!-- Top Floating Bar (hidden in print & PDF) -->
    <div class="action-bar">
      <div class="action-bar-info">
        <span class="action-bar-badge">${isCompleted ? 'Laudo Homologado' : 'Pré-visualização'}</span>
        <span><strong>ECOCLINIC</strong> — ${safePatientName}</span>
      </div>
      <div class="action-bar-buttons">
        <button type="button" class="btn btn-secondary" onclick="window.print()">
          Imprimir
        </button>
        <button type="button" class="btn btn-primary" id="btn-download-pdf" onclick="generateMultiPagePdf()">
          Baixar PDF Timbrado
        </button>
      </div>
    </div>

    <!-- Fixed Letterhead Layer for Native Browser Print (repeats on every page) -->
    <div class="print-letterhead-fixed" aria-hidden="true">
      ${letterheadSvg}
    </div>

    <!-- On-Screen A4 Preview -->
    <div class="sheet-stage">
      <div class="a4-sheet" id="report-sheet">
        <!-- Faint Watermark (Screen Preview) -->
        <div class="screen-watermark" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="430" height="430">
            <g transform="translate(80, 80)" opacity="0.045" stroke="#4F97D8" fill="none" stroke-width="2.1">
              <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(30)" />
              <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(-30)" />
              <ellipse cx="0" cy="0" rx="64" ry="25" transform="rotate(90)" />
              <circle cx="0" cy="0" r="10.5" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2.1" />
              <circle cx="44" cy="-33" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
              <circle cx="-55" cy="-18" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
              <circle cx="11" cy="60" r="6.2" fill="#FFFFFF" stroke="#4F97D8" stroke-width="2" />
            </g>
          </svg>
        </div>

        <!-- Top Letterhead Art (Screen Preview) -->
        <div class="screen-header-art" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 29" width="100%" height="100%" preserveAspectRatio="xMidYMin meet">
            <path d="M 0,0 L 133.5,0 A 7.6,7.6 0 0,1 125.9,7.6 L 0,7.6 Z" fill="#679BFF" />
            <path d="M 0,7.6 L 109.5,7.6 A 3.9,3.9 0 0,1 109.5,15.4 L 0,15.4 Z" fill="#9BBFFF" />
            <path d="M 0,15.4 L 92.5,15.4 A 3.9,3.9 0 0,1 92.5,23.2 L 0,23.2 Z" fill="#D4E4FF" />
            <g transform="translate(162.5, 4.5)">
              <path d="M 8.6,10.3 C 6.9,6.6 7.5,2.2 10.6,0.9 C 13.5,-0.3 16.4,1.6 16.1,4.8 C 15.8,7.6 12.1,9.4 8.6,10.3 Z" fill="#1B72B8" />
              <path d="M 7.6,10.7 C 4.7,10.6 2.1,9.0 2.3,6.9 C 2.5,5.1 4.5,4.6 6.2,5.9 C 7.5,7.0 7.7,9.0 7.6,10.7 Z" fill="#1B72B8" />
              <path d="M 7.8,11.3 C 4.8,11.9 2.0,13.6 2.3,16.1 C 2.6,18.2 5.0,18.7 6.8,17.3 C 8.4,16.0 8.5,13.3 7.8,11.3 Z" fill="#1B72B8" />
              <text x="9.8" y="14.9" font-size="4.85" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-weight="800" fill="#1B72B8" letter-spacing="0.15">ECOCLINIC</text>
              <text x="10.0" y="17.3" font-size="1.48" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-weight="500" fill="#247AC0" letter-spacing="0.48">MEDICINA DO TRABALHO</text>
            </g>
          </svg>
        </div>

        <!-- Document Content Flow (cloned cleanly for multi-page PDF export) -->
        <div class="document-body" id="pdf-content-body">
          <div class="doc-title-block">
            <h1 class="doc-title">Parecer Técnico Médico-Pericial</h1>
            <div class="doc-protocol">Protocolo Eletrônico #${protocolCode} &bull; Emissão: ${analysisDate}</div>
          </div>

          ${!isCompleted ? '<div class="draft-notice">PRÉ-VISUALIZAÇÃO DA MINUTA — DOCUMENTO AINDA NÃO HOMOLOGADO PELO MÉDICO PERITO</div>' : ''}

          <div class="meta-box">
            <div class="meta-item">
              <span class="label">Paciente Avaliado(a)</span>
              <span class="value">${safePatientName}</span>
            </div>
            <div class="meta-item">
              <span class="label">Empresa / Solicitante</span>
              <span class="value">${safePartnerName}</span>
            </div>
            <div class="meta-item full-width">
              <span class="label">CID(s) Identificados</span>
              <span class="value cid-value">${safeCids}</span>
            </div>
          </div>

          <div class="markdown-content" id="md-content"></div>

          <div class="footer-signature">
            <div class="signature-line"></div>
            <div class="signature-box">
              <div class="doctor-name">${safeDoctorName}</div>
              ${safeDoctorCrm ? `<div class="doctor-crm">CRM: ${safeDoctorCrm}</div>` : ''}
            </div>

            ${isCompleted ? `
            <div class="auth-seal">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <div class="auth-seal-text">
                <div class="auth-seal-title">Documento Homologado Digitalmente</div>
                <div class="auth-seal-date">Carimbo Temporal: ${signedTimestamp}</div>
              </div>
            </div>
            ` : ''}

            <p class="legal-disclaimer">
              Documento emitido pela Ecoclinic Medicina do Trabalho através da Plataforma EcoPrev de Perícias Médicas Ocupacionais.<br />
              Protocolo #${protocolCode} &bull; A validade e integridade técnica deste parecer obedecem às normas do CFM e legislação previdenciária/trabalhista vigente.
            </p>
          </div>
        </div>

        <!-- Bottom Letterhead Art (Screen Preview) -->
        <div class="screen-footer-art" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 268 210 29" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">
            <g transform="translate(2.5, 270.8)">
              <circle cx="1.6" cy="1.5" r="1.45" fill="#89B4FA" />
              <path d="M 1.15,0.85 C 1.0,1.0 1.0,1.45 1.35,1.8 C 1.7,2.15 2.15,2.15 2.3,2.0 L 2.1,1.75 C 2.0,1.8 1.85,1.75 1.65,1.55 C 1.45,1.35 1.4,1.2 1.45,1.1 Z" fill="#FFFFFF" />
              <text x="4.0" y="2.35" font-size="2.35" font-family="'Inter', 'Segoe UI', Arial, sans-serif" fill="#1F2937">(84) 98624-1813</text>
              <circle cx="1.6" cy="5.5" r="1.45" fill="#89B4FA" />
              <rect x="0.82" y="4.9" width="1.56" height="1.15" rx="0.18" fill="none" stroke="#FFFFFF" stroke-width="0.24" />
              <path d="M 0.88,5.0 L 1.6,5.55 L 2.32,5.0" fill="none" stroke="#FFFFFF" stroke-width="0.24" />
              <text x="4.0" y="6.35" font-size="2.35" font-family="'Inter', 'Segoe UI', Arial, sans-serif" fill="#1F2937">ecoclinic.atendimento@gmail.com</text>
              <text x="0.3" y="10.4" font-size="2.35" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-weight="700" fill="#111827">Av. Francisco Mota, 645, Alto de S&#227;o Manoel &#8211; Mossor&#243;/RN</text>
            </g>
            <path d="M 210,273.6 L 137.0,273.6 A 3.9,3.9 0 0,0 137.0,281.4 L 210,281.4 Z" fill="#D4E4FF" />
            <path d="M 210,281.4 L 120.0,281.4 A 3.9,3.9 0 0,0 120.0,289.2 L 210,289.2 Z" fill="#9BBFFF" />
            <rect x="0" y="289.2" width="210" height="7.8" fill="#679BFF" />
          </svg>
        </div>
      </div>
    </div>

    <script>
      const rawMarkdown = ${serializedMarkdown};
      const letterheadSvgMarkup = ${serializedSvg};
      const pdfFileName = ${serializedFileName};
      const autoDownload = ${autoDownload ? 'true' : 'false'};

      // Render Markdown
      document.getElementById('md-content').innerHTML = marked.parse(rawMarkdown || '');

      // Rasterize the vector ECOCLINIC letterhead SVG to a high-res transparent PNG (200 DPI A4)
      function renderLetterheadPng() {
        return new Promise((resolve) => {
          const blob = new Blob([letterheadSvgMarkup], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = function () {
            const canvas = document.createElement('canvas');
            canvas.width = 1654;  // 210mm @ 200 DPI
            canvas.height = 2339; // 297mm @ 200 DPI
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL('image/png'));
          };
          img.onerror = function () {
            URL.revokeObjectURL(url);
            resolve(null);
          };
          img.src = url;
        });
      }

      async function generateMultiPagePdf() {
        const btn = document.getElementById('btn-download-pdf');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Gerando PDF Timbrado...';
        }

        try {
          const letterheadPng = await renderLetterheadPng();
          const sourceEl = document.getElementById('pdf-content-body');

          // Clone content into an offscreen 174mm container (210mm - 18mm left - 18mm right)
          const wrapper = document.createElement('div');
          wrapper.style.position = 'fixed';
          wrapper.style.left = '-99999px';
          wrapper.style.top = '0';
          wrapper.style.width = '174mm';
          wrapper.style.background = '#FFFFFF';
          wrapper.style.padding = '0';

          const clone = sourceEl.cloneNode(true);
          clone.style.padding = '0';
          wrapper.appendChild(clone);
          document.body.appendChild(wrapper);

          const opt = {
            margin: [32, 18, 31, 18],
            filename: pdfFileName,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              letterRendering: true,
              backgroundColor: '#FFFFFF'
            },
            jsPDF: {
              unit: 'mm',
              format: 'a4',
              orientation: 'portrait'
            },
            pagebreak: {
              mode: ['css', 'legacy'],
              avoid: ['h2', 'h3', '.meta-box', '.footer-signature', 'li', 'blockquote']
            }
          };

          await html2pdf()
            .set(opt)
            .from(wrapper)
            .toPdf()
            .get('pdf')
            .then((pdf) => {
              const totalPages = pdf.internal.getNumberOfPages();
              for (let i = 1; i <= totalPages; i++) {
                pdf.setPage(i);
                if (letterheadPng) {
                  pdf.addImage(letterheadPng, 'PNG', 0, 0, 210, 297, 'ecoclinic-letterhead', 'FAST');
                }
                pdf.setFont('helvetica', 'normal');
                pdf.setFontSize(7.5);
                pdf.setTextColor(100, 116, 139);
                pdf.text('Página ' + i + ' de ' + totalPages, 192, 270.8, { align: 'right' });
              }
            })
            .save();

          document.body.removeChild(wrapper);
        } catch (err) {
          console.error('Erro ao gerar PDF timbrado:', err);
          alert('Não foi possível gerar o PDF automaticamente. Use o botão "Imprimir" e selecione "Salvar como PDF".');
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Baixar PDF Timbrado';
          }
        }
      }

      if (autoDownload) {
        window.addEventListener('load', () => {
          setTimeout(() => {
            generateMultiPagePdf();
          }, 400);
        });
      }
    </script>
  </body>
</html>`;

    return new NextResponse(htmlContent, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
