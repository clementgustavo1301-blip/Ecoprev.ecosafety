"use client";

import { useState, useEffect, ReactNode } from 'react';
import { formatCnpj, formatCountPt } from '@/lib/format';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  Columns2,
  Maximize2,
  FileText,
  FileSignature,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  X,
  FileImage,
  User,
  Clock,
  Quote,
  FileKey2,
  Lock,
  ShieldCheck,
  AlertTriangle,
  PenLine,
  BookOpen,
} from 'lucide-react';

interface DocumentItem {
  id: string;
  type: string;
  url?: string | null;
  createdAt?: string | Date;
}

interface CaseData {
  id: string;
  patientName: string;
  anamnesis?: string | null;
  documents?: DocumentItem[];
  createdAt?: string | Date;
  partner?: {
    id?: string;
    name?: string | null;
    tradeName?: string | null;
    cnpj?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
}

interface ReportData {
  id?: string;
  finalContent?: string | null;
  suggestedCIDs?: string | null;
  causalNexus?: string | null;
}

interface DoctorUser {
  name?: string | null;
  crm?: string | null;
}

const getFileName = (url?: string | null) => {
  if (!url) return 'Documento anexo';
  try {
    const parts = url.split('?')[0].split('/');
    const lastPart = parts[parts.length - 1] || '';
    const subParts = lastPart.split('-');
    if (subParts.length >= 3) {
      return decodeURIComponent(subParts.slice(2).join('-')).replace(/_/g, ' ');
    }
    return decodeURIComponent(lastPart);
  } catch {
    return 'Documento anexo';
  }
};

const isImageUrl = (url?: string | null) =>
  Boolean(url && /\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url));

const isPdfUrl = (url?: string | null) =>
  Boolean(url && /\.pdf(\?.*)?$/i.test(url));

const formatDate = (dateValue?: string | Date | null) => {
  if (!dateValue) return 'Data não informada';
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return 'Data não informada';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const countWords = (text?: string | null) =>
  text ? text.trim().split(/\s+/).filter(Boolean).length : 0;

const formatCrm = (crm?: string | null) => {
  if (!crm) return 'CRM ativo';
  const clean = crm.trim();
  return /^crm\b/i.test(clean) ? clean : `CRM: ${clean}`;
};

// Renderizador seguro de Markdown simples (sem dangerouslySetInnerHTML) para prévia de leitura
function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0f172a]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReportPreview({ markdown }: { markdown: string }) {
  const lines = (markdown || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (/^#{1,2}\s+/.test(trimmed)) {
      blocks.push(
        <h2 key={i}>{trimmed.replace(/^#{1,2}\s+/, '').replace(/\*\*/g, '')}</h2>
      );
      i++;
      continue;
    }

    if (/^#{3,4}\s+/.test(trimmed)) {
      blocks.push(
        <h3 key={i}>{trimmed.replace(/^#{3,4}\s+/, '').replace(/\*\*/g, '')}</h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={`q-${i}`}>
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi === quoteLines.length - 1 ? '!mb-0' : '!mb-1'}>
              {renderInlineBold(ql)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`}>
          {items.map((it, ii) => (
            <li key={ii}>{renderInlineBold(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`}>
          {items.map((it, ii) => (
            <li key={ii}>{renderInlineBold(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(<hr key={i} className="my-4 border-[#dce4ee]" />);
      i++;
      continue;
    }

    blocks.push(<p key={i}>{renderInlineBold(trimmed)}</p>);
    i++;
  }

  return (
    <div className="report-prose max-w-[74ch] mx-auto">
      {blocks.length > 0 ? (
        blocks
      ) : (
        <p className="text-[#64748b] italic">Nenhum conteúdo redigido ainda.</p>
      )}
    </div>
  );
}

export default function ReviewClient({
  caseData,
  reportData,
  doctor,
}: {
  caseData: CaseData;
  reportData: ReportData;
  doctor?: DoctorUser | null;
}) {
  const router = useRouter();
  const [content, setContent] = useState(reportData.finalContent || '');
  const [originalContent, setOriginalContent] = useState(reportData.finalContent || '');
  const [suggestedCIDs, setSuggestedCIDs] = useState(reportData.suggestedCIDs || '');
  const [causalNexus, setCausalNexus] = useState(reportData.causalNexus || '');
  const [loading, setLoading] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [reprocessError, setReprocessError] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  const [viewMode, setViewMode] = useState<'split' | 'standard' | 'company'>('split');
  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');

  const [copiedText, setCopiedText] = useState(false);
  const [insertedText, setInsertedText] = useState(false);

  // Estado do Certificado Digital A1 e modal de assinatura
  const [certStatus, setCertStatus] = useState<{
    checked: boolean;
    hasCertificate: boolean;
    isExpired?: boolean;
    isIcpBrasil?: boolean;
    subjectCn?: string;
    issuerCn?: string;
    validTo?: string;
  }>({ checked: false, hasCertificate: false });
  const [showSignModal, setShowSignModal] = useState(false);
  const [certPassword, setCertPassword] = useState('');
  const [showCertPassword, setShowCertPassword] = useState(false);
  const [signError, setSignError] = useState('');

  useEffect(() => {
    if (!previewDoc && !showSignModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (previewDoc) {
        setPreviewDoc(null);
      } else if (showSignModal && !loading) {
        setShowSignModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewDoc, showSignModal, loading]);

  useEffect(() => {
    fetch('/api/doctor/certificate')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.hasCertificate && data.certificate) {
          setCertStatus({
            checked: true,
            hasCertificate: true,
            isExpired: data.certificate.isExpired,
            isIcpBrasil: data.certificate.isIcpBrasil,
            subjectCn: data.certificate.subjectCn,
            issuerCn: data.certificate.issuerCn,
            validTo: data.certificate.validTo,
          });
        } else {
          setCertStatus({ checked: true, hasCertificate: false });
        }
      })
      .catch(() => setCertStatus({ checked: true, hasCertificate: false }));
  }, []);

  const companyWords = countWords(caseData.anamnesis);
  const reportWords = countWords(content);
  const hasActiveA1 = certStatus.hasCertificate && !certStatus.isExpired;

  const handleCopyCompanyText = async () => {
    if (!caseData.anamnesis) return;
    try {
      await navigator.clipboard.writeText(caseData.anamnesis);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    } catch {
      // Clipboard indisponível
    }
  };

  const handleInsertIntoReport = () => {
    if (!caseData.anamnesis) return;
    const quote = `\n\n> **Relato transcrito da empresa solicitante:**\n> "${caseData.anamnesis.trim()}"\n\n`;
    setContent((prev) => {
      const marker = '## 1. Histórico Profissional e Queixa Principal';
      if (prev.includes(marker)) {
        return prev.replace(marker, `${marker}${quote}`);
      }
      return `${quote}${prev}`;
    });
    setInsertedText(true);
    setTimeout(() => setInsertedText(false), 2200);
  };

  const handleRestoreOriginal = () => {
    if (
      confirm(
        'Deseja restaurar a minuta original gerada pela IA? As alterações manuais não salvas serão revertidas.'
      )
    ) {
      setContent(originalContent);
    }
  };

  const handleReprocessAI = async () => {
    if (
      !confirm(
        'Reanalisar todos os documentos anexados com a IA? A minuta atual no editor será substituída pela nova leitura.'
      )
    ) {
      return;
    }
    setReprocessing(true);
    setReprocessError('');
    try {
      const res = await fetch('/api/ai/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: caseData.id }),
      });
      const data = await res.json();
      if (res.ok && data.report) {
        const nextContent = data.report.finalContent || '';
        setContent(nextContent);
        setOriginalContent(nextContent);
        setSuggestedCIDs(data.report.suggestedCIDs || '');
        setCausalNexus(data.report.causalNexus || '');
        router.refresh();
      } else {
        setReprocessError(data.error || 'Erro ao reprocessar documentos com a IA.');
      }
    } catch {
      setReprocessError('Erro de conexão ao reprocessar documentos com a IA.');
    } finally {
      setReprocessing(false);
    }
  };

  const handleOpenSignModal = () => {
    setSignError('');
    setCertPassword('');
    setShowCertPassword(false);
    setShowSignModal(true);
  };

  const handleConfirmSign = async (allowWithoutA1 = false) => {
    setSignError('');
    if (!allowWithoutA1 && hasActiveA1 && !certPassword.trim()) {
      setSignError('Digite a senha do seu Certificado Digital A1 para assinar o PDF.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/report/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseData.id,
          content,
          certificatePassword: allowWithoutA1 ? undefined : certPassword,
          allowWithoutA1,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowSignModal(false);
        router.push('/doctor/dashboard');
        router.refresh();
      } else {
        setSignError(data.error || 'Erro ao homologar e assinar o laudo.');
      }
    } catch {
      setSignError('Erro de conexão ao homologar o laudo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Barra de controle sticky translúcida */}
      <div className="sticky top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:top-3 z-20 glass-chrome border border-[#0f172a]/[0.08] shadow-[0_4px_20px_-6px_rgba(15,23,42,0.08)] rounded-xl p-2 sm:p-2.5 sm:px-4 flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2 sm:gap-3">
        <div
          role="group"
          aria-label="Modo de visualização"
          className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 bg-[#f1f5f9] p-1 rounded-lg border border-[#0f172a]/[0.08]"
        >
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`px-1.5 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap border active:scale-[0.97] transition-[transform,background-color,color,border-color,box-shadow] duration-150 ease-[var(--ease-out)] ${
              viewMode === 'split'
                ? 'bg-white text-[#124e82] shadow-2xs border-[#0f172a]/[0.08]'
                : 'border-transparent text-[#475569] hover:text-[#0f172a]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
            <span className="lg:hidden">Ambos</span>
            <span className="hidden lg:inline">Comparar</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('standard')}
            className={`px-1.5 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap border active:scale-[0.97] transition-[transform,background-color,color,border-color,box-shadow] duration-150 ease-[var(--ease-out)] ${
              viewMode === 'standard'
                ? 'bg-white text-[#124e82] shadow-2xs border-[#0f172a]/[0.08]'
                : 'border-transparent text-[#475569] hover:text-[#0f172a]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
            <span className="sm:hidden">Laudo</span>
            <span className="hidden sm:inline">Foco no laudo</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('company')}
            className={`px-1.5 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap border active:scale-[0.97] transition-[transform,background-color,color,border-color,box-shadow] duration-150 ease-[var(--ease-out)] ${
              viewMode === 'company'
                ? 'bg-white text-[#124e82] shadow-2xs border-[#0f172a]/[0.08]'
                : 'border-transparent text-[#475569] hover:text-[#0f172a]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-[#b45309] shrink-0" />
            <span>Dossiê</span>
          </button>
        </div>

        <div className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <a
            href={`/api/report/download/${caseData.id}?preview=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 min-h-[40px] sm:min-h-0 rounded-lg whitespace-nowrap"
            title="Abrir pré-visualização no papel timbrado ECOCLINIC"
          >
            <Eye className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
            <span>Ver timbrado</span>
          </a>

          <button
            type="button"
            onClick={handleReprocessAI}
            disabled={reprocessing || loading}
            className="btn-secondary btn-label-stack text-xs font-semibold px-3 py-2 min-h-[40px] sm:min-h-0 rounded-lg disabled:opacity-50"
            title="Reanalisar todos os PDFs e imagens anexados"
          >
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                reprocessing ? 'invisible' : 'visible'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
              <span>Reprocessar IA</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                reprocessing ? 'visible' : 'invisible'
              }`}
            >
              <div className="w-3.5 h-3.5 border-2 border-[#1b72b8]/30 border-t-[#1b72b8] rounded-full animate-spin" />
              <span>Relendo PDFs...</span>
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenSignModal}
            disabled={loading || reprocessing}
            className="col-span-2 sm:col-span-1 btn-verified btn-label-stack text-xs font-semibold px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg disabled:opacity-50"
          >
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                hasActiveA1 ? 'visible' : 'invisible'
              }`}
            >
              <FileSignature className="w-3.5 h-3.5" />
              <span>Assinar com A1</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                hasActiveA1 ? 'invisible' : 'visible'
              }`}
            >
              <FileSignature className="w-3.5 h-3.5" />
              <span>Homologar laudo</span>
            </span>
          </button>
        </div>
      </div>

      {reprocessError && (
        <div
          role="alert"
          className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {reprocessError}
          </span>
          <button
            type="button"
            onClick={() => setReprocessError('')}
            aria-label="Fechar aviso"
            className="text-[#b91c1c] hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grade principal lado a lado */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ═════════ COLUNA ESQUERDA: DOSSIÊ DA EMPRESA ═════════ */}
        <section
          className={`${
            viewMode === 'company'
              ? 'lg:col-span-12'
              : viewMode === 'split'
              ? 'lg:col-span-5'
              : 'hidden lg:block lg:col-span-4'
          }`}
        >
          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#e2e8f0] bg-[#fffdf7] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#fffbeb] border border-[#fde68a] text-[#b45309] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0f172a] truncate">
                    Dossiê enviado pela empresa
                  </h2>
                  <p className="text-xs text-[#64748b] truncate">
                    Relato original e anexos do protocolo
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#92400e] bg-[#fffbeb] border border-[#fde68a] px-2.5 py-0.5 rounded-md shrink-0">
                Original
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4 sm:space-y-5">
              {/* Resumo de identificação */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] text-[#64748b]">Solicitante</p>
                  <p className="font-semibold text-[#0f172a] truncate">
                    {caseData.partner?.tradeName ||
                      caseData.partner?.name ||
                      'Não informada'}
                  </p>
                  {caseData.partner?.cnpj && (
                    <p className="font-mono text-[11px] text-[#64748b] tabular-nums">
                      {formatCnpj(caseData.partner.cnpj)}
                    </p>
                  )}
                </div>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] text-[#64748b]">Colaborador</p>
                  <p className="font-semibold text-[#0f172a] inline-flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
                    <span className="truncate">{caseData.patientName}</span>
                  </p>
                  <p className="text-[11px] text-[#64748b] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDate(caseData.createdAt)}
                  </p>
                </div>
              </div>

              {/* Relato / Anamnese */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <span>Relato clínico e ocupacional</span>
                    <span className="font-normal text-[#64748b] tabular-nums">
                      ({formatCountPt(companyWords, 'palavra', 'palavras')})
                    </span>
                  </h3>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCompanyText}
                      disabled={!caseData.anamnesis}
                      className="btn-secondary inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-md disabled:opacity-40"
                    >
                      {copiedText ? (
                        <>
                          <Check className="w-3 h-3 text-[#0b8765]" />
                          <span className="text-[#0b8765]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#64748b]" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>

                    {viewMode !== 'company' && (
                      <button
                        type="button"
                        onClick={handleInsertIntoReport}
                        disabled={!caseData.anamnesis}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-md bg-[#ebf3fc] hover:bg-[#dceafb] border border-[#c7ddf7] text-[#124e82] transition-colors disabled:opacity-40"
                      >
                        {insertedText ? (
                          <>
                            <Check className="w-3 h-3 text-[#0b8765]" />
                            <span className="text-[#0b8765]">Inserido</span>
                          </>
                        ) : (
                          <>
                            <Quote className="w-3 h-3 text-[#1b72b8]" />
                            <span>Citar no laudo</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-[#f8fafc] border border-[#dce4ee] border-l-[3px] border-l-[#d97706] rounded-xl p-3.5 sm:p-4 text-[13.5px] text-[#1e293b] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] max-h-[340px] overflow-y-auto overscroll-contain">
                  {caseData.anamnesis ? (
                    caseData.anamnesis
                  ) : (
                    <span className="text-[#64748b] italic">
                      Nenhum relato informado pela empresa no cadastro.
                    </span>
                  )}
                </div>
              </div>

              {/* Documentos anexados */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#0f172a]">
                    Documentos e exames anexados
                  </h3>
                  {caseData.documents && caseData.documents.length > 0 && (
                    <span className="text-[11px] font-semibold text-[#124e82] bg-[#ebf3fc] border border-[#c7ddf7] px-2 py-0.5 rounded-md">
                      {formatCountPt(caseData.documents.length, 'arquivo', 'arquivos')}
                    </span>
                  )}
                </div>

                {caseData.documents && caseData.documents.length > 0 ? (
                  <div className="space-y-2">
                    {caseData.documents.map((doc) => {
                      const fileName = getFileName(doc.url);
                      const isImg = isImageUrl(doc.url);
                      const isPdf = isPdfUrl(doc.url);
                      return (
                        <div
                          key={doc.id}
                          className="p-2.5 sm:p-3 rounded-xl border border-[#dce4ee] bg-white hover:border-[#99beff] transition-colors flex items-center justify-between gap-2 sm:gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isImg && doc.url ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="w-10 h-10 rounded-lg overflow-hidden border border-[#dce4ee] shrink-0"
                                title="Ampliar imagem"
                              >
                                <img
                                  src={doc.url}
                                  alt={fileName}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p
                                className="text-[13px] font-semibold text-[#0f172a] truncate"
                                title={fileName}
                              >
                                {fileName}
                              </p>
                              <p className="text-[11px] text-[#64748b]">
                                {isPdf
                                  ? 'Documento PDF'
                                  : isImg
                                  ? 'Imagem médica'
                                  : doc.type}
                              </p>
                            </div>
                          </div>

                          {doc.url && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="btn-secondary text-[11px] font-semibold px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-lg inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#1b72b8]" />
                                <span>Ver</span>
                              </button>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Abrir ${fileName} em nova aba`}
                                className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-[#dce4ee] bg-[#f8fafc] hover:bg-[#ebf3fc] text-[#475569] hover:text-[#1b72b8] flex items-center justify-center transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-[#64748b] bg-[#f8fafc] border border-dashed border-[#cbd5e1] rounded-xl">
                    Nenhum documento anexado a este atendimento.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ═════════ COLUNA DIREITA: MINUTA PERICIAL ═════════ */}
        {viewMode !== 'company' && (
          <section
            className={`${
              viewMode === 'split' ? 'lg:col-span-7' : 'lg:col-span-8'
            }`}
          >
            <div className="surface-sheet rounded-2xl overflow-hidden flex flex-col">
              {/* Cabeçalho do editor com abas Editar / Leitura formatada */}
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#e2e8f0] bg-[#f8fbff] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0f172a]">
                      Minuta técnica pericial
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      <span className="tabular-nums">
                        {formatCountPt(reportWords, 'palavra', 'palavras')}
                      </span>{' '}
                      • edição livre antes da assinatura
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-auto flex items-center gap-2">
                  <div
                    role="tablist"
                    aria-label="Modo do editor"
                    className="relative flex-1 sm:flex-initial grid grid-cols-2 bg-[#eef3f9] border border-[#0f172a]/[0.08] p-0.5 rounded-lg"
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-md bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-transform duration-200 ease-[var(--ease-out)] ${
                        editorTab === 'preview' ? 'translate-x-full' : 'translate-x-0'
                      }`}
                    />
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editorTab === 'edit'}
                      onClick={() => setEditorTab('edit')}
                      className={`relative z-10 px-3 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                        editorTab === 'edit'
                          ? 'text-[#124e82]'
                          : 'text-[#475569] hover:text-[#0f172a]'
                      }`}
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editorTab === 'preview'}
                      onClick={() => setEditorTab('preview')}
                      className={`relative z-10 px-3 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                        editorTab === 'preview'
                          ? 'text-[#124e82]'
                          : 'text-[#475569] hover:text-[#0f172a]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Leitura</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleRestoreOriginal}
                    className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-medium px-3 sm:px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-lg shrink-0"
                    title="Restaurar a minuta original gerada pela IA"
                    aria-label="Restaurar minuta original"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#64748b]" />
                    <span className="hidden sm:inline">Restaurar</span>
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {/* Resumo de CID e Nexo */}
                <div className="bg-[#f4f8ff] border border-[#dce7f7] border-l-[3px] border-l-[#1b72b8] rounded-xl p-4 space-y-2.5 text-xs">
                  <div>
                    <span className="font-bold text-[#475569] block mb-1">
                      CID(s) identificados nos documentos
                    </span>
                    <p className="text-[#124e82] font-semibold leading-relaxed">
                      {suggestedCIDs || 'Não identificado'}
                    </p>
                  </div>
                  {causalNexus && (
                    <div className="pt-2 border-t border-[#dce7f7]">
                      <span className="font-bold text-[#475569] block mb-0.5">
                        Síntese do nexo ocupacional
                      </span>
                      <p className="text-[#1e293b] leading-relaxed">{causalNexus}</p>
                    </div>
                  )}
                </div>

                {/* Área de edição ou leitura formatada */}
                {editorTab === 'edit' ? (
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    aria-label="Texto da minuta técnica pericial"
                    placeholder="Conteúdo pericial do laudo..."
                    className="w-full min-h-[360px] sm:min-h-[540px] bg-white border border-[#cbd5e1] rounded-xl p-4 sm:p-5 text-[15px] sm:text-[14.5px] text-[#0f172a] leading-[1.7] focus:outline-none focus:border-[#1b72b8] focus:ring-3 focus:ring-[#1b72b8]/12 resize-y font-sans"
                  />
                ) : (
                  <div className="min-h-[360px] sm:min-h-[540px] max-h-[70dvh] sm:max-h-[680px] overflow-y-auto overscroll-contain bg-white border border-[#dce4ee] rounded-xl p-4 sm:p-8 shadow-inner">
                    <FormattedReportPreview markdown={content} />
                  </div>
                )}

                {/* Faixa de status da assinatura */}
                <div className="bg-[#f8fafc] border border-[#dce4ee] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        hasActiveA1 ? 'text-[#0b8765]' : 'text-[#b45309]'
                      }`}
                    />
                    <div className="text-xs text-[#475569] leading-relaxed">
                      <p className="text-[#0f172a] font-semibold">
                        Assinatura de {doctor?.name || 'Médico Perito'} (
                        {formatCrm(doctor?.crm)})
                      </p>
                      {certStatus.checked &&
                        (hasActiveA1 ? (
                          <p className="text-[#065f46] font-medium mt-0.5">
                            Certificado A1 pronto (
                            {certStatus.isIcpBrasil ? 'ICP-Brasil' : 'A1'} —{' '}
                            {certStatus.issuerCn}). O PDF será gerado com assinatura PAdES e
                            QR Code.
                          </p>
                        ) : (
                          <p className="text-[#92400e] mt-0.5">
                            Nenhum Certificado Digital A1 ativo.{' '}
                            <Link
                              href="/doctor/settings"
                              className="underline font-semibold text-[#1b72b8] hover:text-[#124e82]"
                            >
                              Cadastrar .pfx/.p12 em Configurações
                            </Link>
                          </p>
                        ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rodapé de ações */}
              <div className="px-4 sm:px-5 py-4 border-t border-[#e2e8f0] bg-[#f8fafc] flex flex-col-reverse sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 justify-end items-stretch sm:items-center">
                <Link
                  href="/doctor/dashboard"
                  className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold"
                >
                  Voltar sem salvar
                </Link>
                <button
                  type="button"
                  onClick={handleOpenSignModal}
                  disabled={loading || reprocessing}
                  className="btn-verified w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FileSignature className="w-4 h-4" />
                  <span>
                    {hasActiveA1
                      ? 'Assinar com certificado A1'
                      : 'Homologar e assinar laudo'}
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ═════════ MODAL DE ASSINATURA DIGITAL A1 ═════════ */}
      {showSignModal && (
        <div
          className="fixed inset-0 z-50 bg-[#071a2f]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain modal-backdrop"
          onClick={() => !loading && setShowSignModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sign-modal-title"
            className="bg-white border-t sm:border border-[#0f172a]/10 rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[92vh] supports-[height:100dvh]:max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden modal-sheet-mobile overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 eco-stripe-bar w-full shrink-0" />
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#e2e8f0] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center">
                  <FileKey2 className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="sign-modal-title"
                    className="text-sm font-bold text-[#0f172a]"
                  >
                    Confirmar assinatura digital
                  </h3>
                  <p className="text-xs text-[#64748b]">
                    Certificado A1 (PAdES / PKCS#7)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowSignModal(false)}
                aria-label="Fechar modal"
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4 overflow-y-auto overscroll-contain">
              {signError && (
                <div
                  role="alert"
                  className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-xs px-3.5 py-2.5 rounded-xl flex items-start gap-2 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{signError}</span>
                </div>
              )}

              {hasActiveA1 ? (
                <>
                  <div className="bg-[#f4f8ff] border border-[#c7ddf7] rounded-xl p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#124e82]">
                        Certificado selecionado
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]">
                        {certStatus.isIcpBrasil ? 'ICP-Brasil A1' : 'A1'}
                      </span>
                    </div>
                    <p className="text-[#0f172a] font-bold text-[13px] pt-0.5 break-words">
                      {certStatus.subjectCn?.replace(/:\d{11,14}$/, '')}
                    </p>
                    <p className="text-[#475569]">Emissor: {certStatus.issuerCn}</p>
                    {certStatus.validTo && (
                      <p className="text-[#065f46] font-medium">
                        Válido até{' '}
                        {new Date(certStatus.validTo).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="a1-sign-password"
                      className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Senha do certificado A1</span>
                    </label>
                    <div className="relative">
                      <input
                        id="a1-sign-password"
                        type={showCertPassword ? 'text' : 'password'}
                        autoFocus
                        value={certPassword}
                        onChange={(e) => setCertPassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !loading) {
                            e.preventDefault();
                            handleConfirmSign(false);
                          }
                        }}
                        placeholder="Digite a senha do arquivo .pfx / .p12"
                        className="input-field pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCertPassword((v) => !v)}
                        aria-label={showCertPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-[#64748b] hover:text-[#0f172a] flex items-center justify-center"
                      >
                        {showCertPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#64748b] mt-1.5 leading-relaxed">
                      A senha desbloqueia o certificado apenas em memória para assinar o PDF
                      timbrado e não fica armazenada.
                    </p>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-3 border-t border-[#e2e8f0]">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setShowSignModal(false)}
                      className="btn-secondary w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl sm:rounded-lg text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={loading || !certPassword.trim()}
                      onClick={() => handleConfirmSign(false)}
                      className="btn-verified w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl sm:rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Assinando PDF...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Assinar PDF agora</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 text-xs space-y-1.5">
                    <p className="font-bold text-[#92400e] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      <span>
                        {certStatus.isExpired
                          ? 'Certificado Digital A1 expirado'
                          : 'Nenhum Certificado Digital A1 cadastrado'}
                      </span>
                    </p>
                    <p className="text-[#78350f] leading-relaxed">
                      Para gerar o PDF com assinatura criptográfica PAdES ICP-Brasil,
                      cadastre seu arquivo <code className="font-mono">.pfx</code> ou{' '}
                      <code className="font-mono">.p12</code> em Configurações.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Link
                      href="/doctor/settings"
                      className="btn-primary w-full inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 min-h-[44px] rounded-xl"
                    >
                      <FileKey2 className="w-4 h-4" />
                      <span>Cadastrar certificado A1</span>
                    </Link>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleConfirmSign(true)}
                      className="btn-secondary w-full inline-flex items-center justify-center text-xs font-semibold px-4 py-2.5 min-h-[44px] rounded-xl disabled:opacity-50"
                    >
                      {loading
                        ? 'Homologando...'
                        : 'Homologar eletronicamente sem certificado A1'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═════════ MODAL DE VISUALIZAÇÃO DE ANEXO ═════════ */}
      {previewDoc && previewDoc.url && (
        <div
          className="fixed inset-0 z-50 bg-[#071a2f]/65 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-6 overscroll-contain modal-backdrop"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-[#0f172a]/10 rounded-2xl w-full max-w-5xl max-h-[94vh] supports-[height:100dvh]:max-h-[94dvh] flex flex-col shadow-2xl overflow-hidden modal-panel overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {isImageUrl(previewDoc.url) ? (
                  <FileImage className="w-4 h-4 text-[#1b72b8] shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-[#1b72b8] shrink-0" />
                )}
                <span className="text-xs sm:text-sm font-bold text-[#0f172a] truncate">
                  {getFileName(previewDoc.url)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir documento em nova aba"
                  className="btn-secondary text-xs font-semibold inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 rounded-lg"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#1b72b8]" />
                  <span className="hidden sm:inline">Nova aba</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Fechar visualização"
                  className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-[#475569] hover:bg-[#e2e8f0] hover:text-[#0f172a] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-2 sm:p-4 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:pb-4 overflow-auto overscroll-contain flex-1 flex flex-col items-center justify-center gap-2 bg-[#f1f5f9] min-h-[320px] sm:min-h-[480px]">
              {isImageUrl(previewDoc.url) ? (
                <img
                  src={previewDoc.url}
                  alt={getFileName(previewDoc.url)}
                  className="max-w-full max-h-[76dvh] sm:max-h-[78vh] object-contain rounded-lg border border-[#cbd5e1] bg-white shadow-md"
                />
              ) : isPdfUrl(previewDoc.url) ? (
                <>
                  <p className="md:hidden text-[11px] text-[#475569] text-center px-2">
                    No celular, toque no ícone de abrir em nova aba para ler todas as páginas com zoom.
                  </p>
                  <iframe
                    src={previewDoc.url}
                    className="w-full h-[74dvh] sm:h-[78vh] border border-[#cbd5e1] rounded-lg bg-white"
                    title="Visualizador de PDF"
                  />
                </>
              ) : (
                <div className="text-center p-8 max-w-md bg-white rounded-xl border border-[#dce4ee]">
                  <FileText className="w-12 h-12 text-[#64748b] mx-auto mb-3" />
                  <p className="text-sm font-bold text-[#0f172a]">
                    {getFileName(previewDoc.url)}
                  </p>
                  <p className="text-xs text-[#64748b] mt-1 mb-4">
                    Abra o arquivo em uma nova aba para visualizar ou baixar.
                  </p>
                  <a
                    href={previewDoc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary inline-flex items-center gap-2 text-xs font-semibold px-5 py-2.5 rounded-xl"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Abrir documento</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
