"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Building2, 
  Bot, 
  Sparkles, 
  Copy, 
  Check, 
  RotateCcw, 
  Columns, 
  Maximize2, 
  FileText, 
  FileSignature, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  ExternalLink, 
  X, 
  FileImage, 
  User, 
  Clock, 
  Calendar, 
  Scale, 
  Quote,
  FileKey2,
  Lock,
  ShieldCheck,
  AlertTriangle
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
  if (!url) return 'Documento Anexo';
  try {
    const parts = url.split('/');
    const lastPart = parts[parts.length - 1] || '';
    const subParts = lastPart.split('-');
    if (subParts.length >= 3) {
      return decodeURIComponent(subParts.slice(2).join('-'));
    }
    return decodeURIComponent(lastPart);
  } catch {
    return 'Documento Anexo';
  }
};

const isImageUrl = (url?: string | null) => {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url);
};

const isPdfUrl = (url?: string | null) => {
  if (!url) return false;
  return /\.pdf(\?.*)?$/i.test(url);
};

const formatDate = (dateValue?: string | Date | null) => {
  if (!dateValue) return 'Data não informada';
  try {
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return 'Data não informada';
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Data não informada';
  }
};

const countWords = (text?: string | null) => {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
};

export default function ReviewClient({ 
  caseData, 
  reportData, 
  doctor 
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
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  // Certificado Digital A1 signing modal state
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
  const [signError, setSignError] = useState('');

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
  
  // View mode: 'split' (50/50 comparison), 'standard' (35/65 edit focus), 'company' (full company view)
  const [viewMode, setViewMode] = useState<'split' | 'standard' | 'company'>('split');
  
  // Feedback states
  const [copiedText, setCopiedText] = useState(false);
  const [insertedText, setInsertedText] = useState(false);

  const companyWords = countWords(caseData.anamnesis);
  const companyChars = caseData.anamnesis ? caseData.anamnesis.length : 0;
  const reportWords = countWords(content);

  const handleCopyCompanyText = async () => {
    if (!caseData.anamnesis) return;
    try {
      await navigator.clipboard.writeText(caseData.anamnesis);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    } catch (err) {
      console.error('Falha ao copiar:', err);
    }
  };

  const handleInsertIntoReport = () => {
    if (!caseData.anamnesis) return;
    const quote = `\n\n> **[Relato transcrito da empresa empregadora]:**\n> "${caseData.anamnesis.trim()}"\n\n`;
    
    setContent(prev => {
      const marker = '## 1. Histórico Profissional e Queixa Principal';
      if (prev.includes(marker)) {
        return prev.replace(marker, `${marker}${quote}`);
      }
      return `${quote}${prev}`;
    });
    
    setInsertedText(true);
    setTimeout(() => setInsertedText(false), 2500);
  };

  const handleRestoreOriginal = () => {
    if (confirm("Deseja restaurar a minuta original gerada pela IA? Todas as alterações manuais não salvas serão revertidas.")) {
      setContent(originalContent);
    }
  };

  const handleReprocessAI = async () => {
    if (!confirm("Deseja reanalisar todos os documentos anexados com a IA? A minuta atual no editor será substituída pela nova leitura.")) {
      return;
    }
    setReprocessing(true);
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
        alert(data.error || "Erro ao reprocessar documentos com a IA.");
      }
    } catch (e) {
      console.error(e);
      alert("Erro de conexão ao reprocessar documentos com a IA.");
    } finally {
      setReprocessing(false);
    }
  };

  const handleOpenSignModal = () => {
    setSignError('');
    setCertPassword('');
    setShowSignModal(true);
  };

  const handleConfirmSign = async (allowWithoutA1 = false) => {
    setSignError('');
    if (!allowWithoutA1 && certStatus.hasCertificate && !certStatus.isExpired && !certPassword.trim()) {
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
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShowSignModal(false);
        router.push('/doctor/dashboard');
        router.refresh();
      } else {
        setSignError(data.error || "Erro ao homologar e assinar laudo.");
      }
    } catch (e) {
      console.error(e);
      setSignError("Erro de conexão ao homologar o laudo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* Comparison Toolbar */}
      <div className="bg-[#141414] border border-[#1e1e1e] p-3.5 md:p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#eab308]/10 border border-[#eab308]/20 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 text-[#eab308]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-bold text-white">
                Comparador Clínico: Empresa vs Minuta da IA
              </span>
              <span className="hidden sm:inline-block text-[11px] bg-[#10a37f]/10 text-[#10a37f] border border-[#10a37f]/20 px-2 py-0.5 rounded font-medium">
                Auditoria Pericial Ativa
              </span>
            </div>
            <p className="text-xs text-[#888]">
              Compare o relato original do RH com a interpretação técnica da IA antes da assinatura digital.
            </p>
          </div>
        </div>

        {/* View mode toggle pills */}
        <div className="flex items-center gap-1.5 bg-[#0a0a0a] p-1 rounded-lg border border-[#262626] self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
              viewMode === 'split' 
                ? 'bg-[#1e1e1e] text-white border border-[#333] shadow-sm' 
                : 'text-[#737373] hover:text-[#e5e5e5]'
            }`}
            title="Lado a lado com larguras iguais (50% / 50%) para comparação direta"
          >
            <Columns className="w-3.5 h-3.5 text-[#10a37f]" />
            <span>Comparar (50/50)</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('standard')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
              viewMode === 'standard' 
                ? 'bg-[#1e1e1e] text-white border border-[#333] shadow-sm' 
                : 'text-[#737373] hover:text-[#e5e5e5]'
            }`}
            title="Mais espaço para redação do laudo pericial (35% / 65%)"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#eab308]" />
            <span>Foco no Laudo</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('company')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
              viewMode === 'company' 
                ? 'bg-[#1e1e1e] text-white border border-[#333] shadow-sm' 
                : 'text-[#737373] hover:text-[#e5e5e5]'
            }`}
            title="Visualizar somente os dados e relato enviados pela empresa"
          >
            <Building2 className="w-3.5 h-3.5 text-[#eab308]" />
            <span>Ver Empresa</span>
          </button>
        </div>
      </div>

      {/* Main Grid Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        
        {/* ========================================================================= */}
        {/* LEFT COLUMN: WHAT THE COMPANY TYPED (EMPRESA / PARCEIRO) */}
        {/* ========================================================================= */}
        <div className={`flex flex-col gap-6 ${
          viewMode === 'company' 
            ? 'lg:col-span-12' 
            : viewMode === 'split' 
              ? 'lg:col-span-6' 
              : 'lg:col-span-4'
        }`}>
          <div className="bg-[#141414] border border-[#2e2617] rounded-xl overflow-hidden shadow-2xl flex flex-col">
            
            {/* Header: Company Input */}
            <div className="px-5 py-4 border-b border-[#2e2617] bg-gradient-to-r from-[#1c1811] to-[#141414] flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#eab308]" />
                  <h2 className="text-sm font-bold text-white">
                    Texto Digitado pela Empresa
                  </h2>
                </div>
                <span className="text-xs text-[#a39882]">Relato original registrado pelo RH / Parceiro</span>
              </div>
              <span className="bg-[#eab308]/15 text-[#eab308] border border-[#eab308]/30 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-[#eab308] rounded-full" />
                Original da Empresa
              </span>
            </div>
            
            <div className="p-5 flex flex-col gap-5">
              
              {/* Partner & Case Metadata Card */}
              <div className="bg-[#0a0a0a] border border-[#262626] rounded-lg p-3.5 text-xs text-[#a3a3a3] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[#666] block uppercase tracking-wider font-semibold text-[10px]">Empresa Cadastrante</span>
                  <p className="text-white font-medium flex items-center gap-1.5 truncate">
                    <Building2 className="w-3.5 h-3.5 text-[#eab308] shrink-0" />
                    {caseData.partner?.tradeName || caseData.partner?.name || 'Não informada'}
                  </p>
                  {caseData.partner?.cnpj && (
                    <p className="text-[#888] font-mono text-[11px]">CNPJ: {caseData.partner.cnpj}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[#666] block uppercase tracking-wider font-semibold text-[10px]">Colaborador / Data</span>
                  <p className="text-white font-medium flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-[#10a37f] shrink-0" />
                    {caseData.patientName}
                  </p>
                  <p className="text-[#888] flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3" />
                    {formatDate(caseData.createdAt)}
                  </p>
                </div>
              </div>

              {/* The Company's Typed Text (Anamnesis) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <label className="text-xs uppercase tracking-wider font-bold text-[#eab308] flex items-center gap-1.5">
                      <Quote className="w-3.5 h-3.5" />
                      Relato Clínico & Ocupacional
                    </label>
                    <span className="text-[11px] text-[#737373]">
                      ({companyWords} palavras • {companyChars} caracteres)
                    </span>
                  </div>

                  {/* Actions for Company Text */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCompanyText}
                      disabled={!caseData.anamnesis}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-[#1f1a10] hover:bg-[#2e2617] border border-[#eab308]/30 text-[#eab308] transition-all font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Copiar texto da empresa para a área de transferência"
                    >
                      {copiedText ? (
                        <>
                          <Check className="w-3 h-3 text-[#10a37f]" />
                          <span className="text-[#10a37f]">Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>

                    {viewMode !== 'company' && (
                      <button
                        type="button"
                        onClick={handleInsertIntoReport}
                        disabled={!caseData.anamnesis}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-[#161616] hover:bg-[#222] border border-[#333] text-white transition-all font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Inserir citação deste relato diretamente no histórico do laudo"
                      >
                        {insertedText ? (
                          <>
                            <Check className="w-3 h-3 text-[#10a37f]" />
                            <span className="text-[#10a37f]">Inserido!</span>
                          </>
                        ) : (
                          <>
                            <Quote className="w-3 h-3 text-[#10a37f]" />
                            <span>Citar no Laudo</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Box showing company's text */}
                <div className="bg-[#0b0c0e] border-2 border-[#2b2518] border-l-4 border-l-[#eab308] p-4 rounded-lg text-sm text-[#f3f4f6] leading-relaxed whitespace-pre-wrap font-sans selection:bg-[#eab308]/30 max-h-[500px] overflow-y-auto shadow-inner">
                  {caseData.anamnesis ? (
                    caseData.anamnesis
                  ) : (
                    <span className="text-[#666] italic">
                      Nenhuma observação ou relato digitado pela empresa no momento do cadastro.
                    </span>
                  )}
                </div>
              </div>

              {/* Attached Documents */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs uppercase tracking-wider font-semibold text-[#888] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#10a37f]" />
                    Documentos e Exames Anexados
                  </label>
                  {caseData.documents && caseData.documents.length > 0 && (
                    <span className="text-[11px] text-[#10a37f] bg-[#10a37f]/10 border border-[#10a37f]/20 px-2 py-0.5 rounded font-medium">
                      {caseData.documents.length} anexo(s)
                    </span>
                  )}
                </div>
                
                <div className="border border-[#262626] rounded-lg overflow-hidden bg-[#0a0a0a]">
                  {caseData.documents && caseData.documents.length > 0 ? (
                    <div className="divide-y divide-[#222]">
                      {caseData.documents.map((doc: DocumentItem) => {
                        const fileName = getFileName(doc.url);
                        const isImg = isImageUrl(doc.url);
                        return (
                          <div key={doc.id} className="p-3 flex flex-col gap-2 bg-[#0a0a0a] hover:bg-[#121212] transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              {isImg && doc.url ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewDoc(doc)}
                                  className="w-10 h-10 rounded-lg overflow-hidden border border-[#262626] bg-[#161616] shrink-0 group relative focus:outline-none"
                                  title="Clique para ampliar"
                                >
                                  <img src={doc.url} alt={fileName} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                </button>
                              ) : (
                                <div className="w-10 h-10 rounded-lg border border-[#262626] bg-white/5 flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5 text-[#10a37f]" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-white truncate" title={fileName}>
                                  {fileName}
                                </p>
                                <span className="text-[11px] text-[#737373] uppercase tracking-wider">
                                  {doc.type === 'OUTRO' ? (isImg ? 'Foto / Imagem' : 'Documento Médico') : doc.type}
                                </span>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            {doc.url ? (
                              <div className="flex items-center gap-2 pt-1 border-t border-[#1a1a1a]">
                                <button
                                  type="button"
                                  onClick={() => setPreviewDoc(doc)}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs text-white px-2.5 py-1.5 rounded-md bg-[#1e1e1e] hover:bg-[#262626] border border-[#2e2e2e] transition-all font-medium"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#10a37f]" />
                                  Visualizar
                                </button>
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs text-[#10a37f] hover:text-[#12b88e] px-2.5 py-1.5 rounded-md bg-[#10a37f]/10 hover:bg-[#10a37f]/20 border border-[#10a37f]/25 transition-all font-medium"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Abrir ↗
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs text-[#737373] italic">Sem URL disponível</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[#737373] text-center italic">
                      Nenhum anexo adicional enviado pela empresa.
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: WHAT THE AI GENERATED (MINUTA TÉCNICA & EDICAO MÉDICA) */}
        {/* ========================================================================= */}
        {viewMode !== 'company' && (
          <div className={`flex flex-col ${
            viewMode === 'split' ? 'lg:col-span-6' : 'lg:col-span-8'
          }`}>
            <div className="bg-[#141414] border border-[#173327] rounded-xl overflow-hidden shadow-2xl flex-1 flex flex-col">
              
              {/* Header: AI Report & Medical Signing */}
              <div className="px-5 py-4 border-b border-[#173327] bg-gradient-to-r from-[#11241c] to-[#141414] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-[#10a37f]" />
                    <h2 className="text-sm font-bold text-white">
                      Minuta Técnica Gerada por IA
                    </h2>
                  </div>
                  <span className="text-xs text-[#73a38a]">
                    Estruturada para validação, edição pericial e homologação
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`/api/report/download/${caseData.id}?preview=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#161616] hover:bg-[#19283a] text-[#679BFF] border border-[#679BFF]/35 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all"
                    title="Abrir pré-visualização no papel timbrado oficial ECOCLINIC"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Ver Timbrado</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReprocessAI}
                    disabled={reprocessing || loading}
                    className="bg-[#161616] hover:bg-[#1f2e28] text-[#10a37f] border border-[#10a37f]/35 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Reanalisar todos os PDFs e imagens anexados com a IA"
                  >
                    {reprocessing ? (
                      <>
                        <div className="w-3 h-3 border-2 border-[#10a37f]/30 border-t-[#10a37f] rounded-full animate-spin" />
                        <span>Relendo documentos...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-[#10a37f]" />
                        <span>Reprocessar IA</span>
                      </>
                    )}
                  </button>
                  <span className="bg-[#10a37f]/15 text-[#10a37f] border border-[#10a37f]/30 px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <Sparkles className="w-3 h-3 text-[#10a37f]" />
                    Minuta IA (Editável)
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col gap-4">
                
                {/* AI Insights Bar */}
                <div className="bg-[#0b1411] border border-[#16382a] p-3.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#888] font-semibold uppercase text-[10px]">CID-10 Sugerido:</span>
                      <span className="text-[#10a37f] font-mono font-bold bg-[#10a37f]/10 px-2 py-0.5 rounded border border-[#10a37f]/20">
                        {suggestedCIDs || 'Não identificado'}
                      </span>
                    </div>

                    {causalNexus && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#888] font-semibold uppercase text-[10px]">Nexo Ocupacional:</span>
                        <span className="text-white font-medium bg-white/5 px-2 py-0.5 rounded border border-white/10">
                          {causalNexus}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[#666] text-[11px]">
                      {reportWords} palavras no laudo
                    </span>
                    <button
                      type="button"
                      onClick={handleRestoreOriginal}
                      className="text-xs text-[#a3a3a3] hover:text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-white/5 transition-colors border border-transparent hover:border-[#333]"
                      title="Restaurar o texto original gerado pela IA"
                    >
                      <RotateCcw className="w-3 h-3 text-[#10a37f]" />
                      Restaurar IA
                    </button>
                  </div>
                </div>

                {/* Audit Comparison Advice */}
                <div className="bg-[#121212] border border-[#262626] p-3 rounded-lg flex items-start gap-2.5 text-xs text-[#a3a3a3]">
                  <AlertCircle className="w-4 h-4 text-[#10a37f] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-white">Auditoria Comparativa:</strong> Verifique se a IA capturou com precisão os fatos relatados pela empresa à esquerda. Você tem autonomia técnica total para editar diagnósticos, conclusões ou nexo causal no editor abaixo antes de assinar.
                  </p>
                </div>

                {/* Textarea Editor */}
                <div className="flex-1 flex flex-col min-h-[460px]">
                  <textarea 
                    className="w-full flex-1 bg-[#0a0a0a] border border-[#262626] rounded-lg p-4 md:p-5 text-sm text-[#e5e5e5] leading-relaxed placeholder-[#404040] focus:outline-none focus:border-[#10a37f]/50 focus:ring-1 focus:ring-[#10a37f]/30 transition-all font-mono resize-y min-h-[460px] shadow-inner"
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    spellCheck="false"
                    placeholder="Conteúdo pericial da minuta gerada pela IA..."
                  />
                </div>
                
                {/* Doctor Stamp Banner */}
                <div className="p-3.5 bg-[#111] border border-[#1e1e1e] rounded-lg flex gap-3 items-start justify-between">
                  <div className="flex gap-3 items-start">
                    <CheckCircle2 className="w-5 h-5 text-[#10a37f] shrink-0 mt-0.5" />
                    <div className="text-xs text-[#a3a3a3] leading-relaxed">
                      <strong className="text-white">Autenticação e Assinatura Digital A1:</strong> O laudo será homologado com carimbo profissional de <span className="text-[#10a37f] font-semibold">{doctor?.name || 'Médico Perito'}</span> ({doctor?.crm ? `CRM: ${doctor.crm}` : 'CRM Ativo'}).
                      {certStatus.checked && (
                        certStatus.hasCertificate && !certStatus.isExpired ? (
                          <span className="block mt-1 text-[#34d399] font-medium">
                            ✓ Certificado A1 pronto ({certStatus.isIcpBrasil ? 'ICP-Brasil' : 'A1'} — {certStatus.issuerCn}) • Assinatura criptográfica PAdES no PDF.
                          </span>
                        ) : (
                          <span className="block mt-1 text-[#eab308]">
                            ⚠ Nenhum Certificado Digital A1 ativo.{' '}
                            <Link href="/doctor/settings" className="underline text-[#6CA1FF] hover:text-white">
                              Cadastrar arquivo .pfx/.p12 em Configurações
                            </Link>
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="px-5 py-4 border-t border-[#1e1e1e] bg-[#111] flex gap-3 justify-end items-center">
                <Link 
                  href="/doctor/dashboard" 
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a] transition-all"
                >
                  Voltar sem Salvar
                </Link>
                <button 
                  type="button" 
                  className="btn-primary px-6 py-2.5 rounded-lg text-sm font-semibold text-white flex items-center gap-2 shadow-lg shadow-[#10a37f]/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleOpenSignModal} 
                  disabled={loading}
                >
                  <FileSignature className="w-4 h-4" />
                  {certStatus.hasCertificate && !certStatus.isExpired
                    ? 'Assinar com Certificado A1'
                    : 'Homologar e Assinar Laudo'}
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
      
      {/* A1 Digital Certificate Signing Modal */}
      {showSignModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !loading && setShowSignModal(false)}
        >
          <div
            className="bg-[#141414] border border-[#262626] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#222] bg-[#111] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#10a37f]/15 border border-[#10a37f]/30 flex items-center justify-center">
                  <FileKey2 className="w-4 h-4 text-[#10a37f]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Assinatura Digital de Laudo</h3>
                  <p className="text-[11px] text-[#737373]">Certificado Digital A1 (PAdES / PKCS#7)</p>
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowSignModal(false)}
                className="p-1 text-[#737373] hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {signError && (
                <div className="bg-[#ef4444]/10 border border-[#ef4444]/30 text-[#f87171] text-xs px-3.5 py-2.5 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{signError}</span>
                </div>
              )}

              {certStatus.hasCertificate && !certStatus.isExpired ? (
                <>
                  <div className="bg-[#0b1411] border border-[#16382a] rounded-xl p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-[#10a37f]">
                        Certificado A1 Selecionado
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#10a37f]/20 text-[#34d399]">
                        {certStatus.isIcpBrasil ? 'ICP-Brasil' : 'A1'}
                      </span>
                    </div>
                    <p className="text-white font-semibold">{certStatus.subjectCn}</p>
                    <p className="text-[#888]">Emissor: {certStatus.issuerCn}</p>
                    {certStatus.validTo && (
                      <p className="text-[#73a38a]">
                        Válido até {new Date(certStatus.validTo).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#10a37f]" />
                      Senha do Certificado Digital A1
                    </label>
                    <input
                      type="password"
                      autoFocus
                      value={certPassword}
                      onChange={(e) => setCertPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !loading) {
                          e.preventDefault();
                          handleConfirmSign(false);
                        }
                      }}
                      placeholder="Digite a senha do seu .pfx / .p12"
                      className="w-full bg-[#0a0a0a] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#525252] focus:outline-none focus:border-[#10a37f]/60"
                    />
                    <p className="text-[11px] text-[#666] mt-1.5">
                      O sistema gerará o PDF oficial no timbrado ECOCLINIC com a assinatura criptográfica A1 embutida e código de verificação público.
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#222]">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setShowSignModal(false)}
                      className="px-4 py-2 rounded-lg text-xs font-medium text-[#a3a3a3] hover:text-white hover:bg-white/5"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={loading || !certPassword.trim()}
                      onClick={() => handleConfirmSign(false)}
                      className="btn-primary px-5 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Assinando PDF (PAdES)...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Assinar com Certificado A1
                        </>
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-[#eab308]/10 border border-[#eab308]/25 rounded-xl p-4 text-xs text-[#e5e5e5] space-y-2">
                    <p className="font-semibold text-[#facc15] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      {certStatus.isExpired
                        ? 'Seu Certificado Digital A1 está expirado'
                        : 'Nenhum Certificado Digital A1 cadastrado'}
                    </p>
                    <p className="text-[#a3a3a3] leading-relaxed">
                      Para assinar PDFs criptograficamente com validade ICP-Brasil (PAdES), cadastre seu arquivo <code className="text-[#6CA1FF]">.pfx</code> ou <code className="text-[#6CA1FF]">.p12</code> em Configurações do Médico.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Link
                      href="/doctor/settings"
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#1B72B8] hover:bg-[#155E99] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-all"
                    >
                      <FileKey2 className="w-4 h-4" />
                      Cadastrar Certificado A1 (.pfx/.p12)
                    </Link>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleConfirmSign(true)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#1a1a1a] hover:bg-[#242424] border border-[#333] text-[#d4d4d4] text-xs font-medium px-4 py-2.5 rounded-lg transition-all disabled:opacity-50"
                    >
                      {loading ? 'Homologando...' : 'Continuar com assinatura eletrônica simples (sem A1)'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && previewDoc.url && (
        <div 
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 animate-fadeIn"
          onClick={() => setPreviewDoc(null)}
        >
          <div 
            className="bg-[#141414] border border-[#262626] rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-[#262626] flex items-center justify-between bg-[#111]">
              <div className="flex items-center gap-2 min-w-0">
                {isImageUrl(previewDoc.url) ? (
                  <FileImage className="w-4 h-4 text-[#10a37f] shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-[#10a37f] shrink-0" />
                )}
                <span className="text-sm font-medium text-white truncate max-w-md">
                  {getFileName(previewDoc.url)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#10a37f] hover:text-[#12b88e] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10a37f]/10 border border-[#10a37f]/20 hover:bg-[#10a37f]/20 transition-all font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir em nova aba
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-[#737373] hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                  title="Fechar visualização"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-[#0a0a0a] min-h-[450px]">
              {isImageUrl(previewDoc.url) ? (
                <img
                  src={previewDoc.url}
                  alt={getFileName(previewDoc.url)}
                  className="max-w-full max-h-[75vh] object-contain rounded border border-[#1e1e1e] shadow-lg"
                />
              ) : isPdfUrl(previewDoc.url) ? (
                <iframe
                  src={previewDoc.url}
                  className="w-full h-[75vh] border-0 rounded bg-white"
                  title="Visualizador de PDF"
                />
              ) : (
                <div className="text-center p-8 max-w-md">
                  <FileText className="w-16 h-16 text-[#737373] mx-auto mb-4" />
                  <p className="text-sm text-white font-medium mb-1">{getFileName(previewDoc.url)}</p>
                  <p className="text-xs text-[#737373] mb-4">Clique abaixo para abrir ou baixar o arquivo original completo.</p>
                  <a
                    href={previewDoc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary inline-flex items-center gap-2 text-white text-xs font-medium px-5 py-2.5 rounded-lg"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Abrir Documento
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
