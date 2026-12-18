"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  FileText,
  FileImage,
  User,
  X,
  AlertCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { formatCountPt, formatFileSize } from '@/lib/format';

export default function NewCase() {
  const router = useRouter();
  const [patientName, setPatientName] = useState('');
  const [anamnesis, setAnamnesis] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verifying, setVerifying] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated || data.user.role !== 'PARTNER') {
          router.push('/login?role=PARTNER');
        } else {
          setVerifying(false);
        }
      })
      .catch(() => {
        router.push('/login?role=PARTNER');
      });
  }, [router]);

  const addFiles = (incoming: FileList | File[] | null) => {
    if (!incoming) return;
    const list = Array.from(incoming);
    if (list.length === 0) return;
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const unique = list.filter((f) => !seen.has(`${f.name}-${f.size}`));
      return [...prev, ...unique];
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const totalSizeMb = (
    files.reduce((acc, f) => acc + f.size, 0) /
    (1024 * 1024)
  ).toFixed(2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      let uploadedUrls: string[] = [];
      if (files.length > 0) {
        const formData = new FormData();
        files.forEach((f) => formData.append('files', f));

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          uploadedUrls = uploadData.urls;
        } else {
          setErrorMsg('Não foi possível enviar os arquivos anexados. Tente novamente.');
          setLoading(false);
          return;
        }
      }

      const res = await fetch('/api/cases/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientName, anamnesis, documents: uploadedUrls }),
      });

      if (res.ok) {
        const { caseId } = await res.json();
        fetch('/api/ai/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caseId }),
        });

        router.push('/partner/dashboard');
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Não foi possível registrar o atendimento.');
      }
    } catch {
      setErrorMsg('Erro de conexão com o servidor. Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
        <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6" aria-busy="true" aria-label="Carregando formulário">
          <div className="h-5 w-48 max-w-full skeleton" />
          <div className="space-y-2">
            <div className="h-8 w-72 max-w-full skeleton" />
            <div className="h-4 w-96 max-w-full skeleton" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-8 surface-sheet rounded-2xl p-4 sm:p-6 space-y-6">
              <div className="space-y-2">
                <div className="h-4 w-48 max-w-full skeleton" />
                <div className="h-11 w-full skeleton rounded-xl" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-64 max-w-full skeleton" />
                <div className="h-36 w-full skeleton rounded-xl" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-56 max-w-full skeleton" />
                <div className="h-36 w-full skeleton rounded-xl" />
              </div>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="surface-sheet rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="h-4 w-44 max-w-full skeleton" />
                <div className="h-14 w-full skeleton" />
                <div className="h-14 w-full skeleton" />
                <div className="h-14 w-full skeleton" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
        <div>
          <Link
            href="/partner/dashboard"
            className="inline-flex items-center gap-2 py-1 min-h-[36px] text-sm font-semibold text-[#425466] hover:text-[#0f4c81] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para meus atendimentos</span>
          </Link>
        </div>

        <header className="surface-dark-hero rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-40"
          />
          <div className="relative z-10 flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] ring-1 ring-white/25 text-white shadow-[0_6px_16px_-4px_rgba(56,189,248,0.45)] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Abertura de protocolo
              </span>
              <h1 className="text-xl sm:text-[28px] font-extrabold text-white tracking-[-0.02em]">
                Novo atendimento pericial
              </h1>
              <p className="text-sm text-[#cfe4fa]">
                Informe o colaborador, anexe os documentos médicos em PDF ou imagem e descreva
                o relato ocupacional.
              </p>
            </div>
          </div>
        </header>

        {errorMsg && (
          <div
            role="alert"
            className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] px-4 py-3 rounded-xl text-sm flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulário principal */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 surface-sheet rounded-2xl overflow-hidden"
          >
            <div className="h-1 eco-stripe-bar w-full" />
            <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div>
                <label
                  htmlFor="patient-name"
                  className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#1b72b8]" />
                  <span>Nome completo do colaborador</span>
                </label>
                <input
                  id="patient-name"
                  type="text"
                  required
                  className="input-field"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Ex.: João Carlos da Silva"
                />
              </div>

              {/* Upload múltiplo com drag-and-drop e remoção individual */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[13px] font-semibold text-[#1e293b] flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#1b72b8]" />
                    <span>Documentação médica (laudos, receitas, exames)</span>
                  </label>
                  {files.length > 0 && (
                    <span className="text-xs text-[#64748b] tabular-nums whitespace-nowrap">
                      {formatCountPt(files.length, 'arquivo', 'arquivos')} • {totalSizeMb} MB
                    </span>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    addFiles(e.dataTransfer.files);
                  }}
                  className={`relative rounded-xl border-2 border-dashed px-4 sm:px-5 py-6 sm:py-8 text-center transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] ${
                    isDragging
                      ? 'border-[#1b72b8] bg-[#ebf3fc] scale-[0.99]'
                      : 'border-[#cbd5e1] bg-[#f8fafc] hover:border-[#6ca1ff]'
                  }`}
                >
                  <input
                    type="file"
                    aria-label="Selecionar arquivos médicos em PDF ou imagem"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    multiple
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#dce4ee] text-[#1b72b8] flex items-center justify-center mx-auto mb-3 shadow-xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#0f172a]">
                    Toque para selecionar ou arraste os arquivos aqui
                  </p>
                  <p className="text-xs text-[#64748b] mt-1">
                    Aceita PDF multipágina, JPG, PNG e WebP. Você pode adicionar vários arquivos.
                  </p>
                </div>

                {files.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {files.map((f, i) => {
                      const isImg = f.type.startsWith('image/');
                      return (
                        <li
                          key={`${f.name}-${i}`}
                          className="flex items-center justify-between gap-3 bg-white border border-[#dce4ee] px-3.5 py-2.5 rounded-xl text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isImg ? (
                              <FileImage className="w-4 h-4 text-[#1b72b8] shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-[#1b72b8] shrink-0" />
                            )}
                            <span
                              className="font-semibold text-[#0f172a] truncate"
                              title={f.name}
                            >
                              {f.name}
                            </span>
                            <span className="text-[#64748b] shrink-0 tabular-nums">
                              ({formatFileSize(f.size)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            aria-label={`Remover ${f.name}`}
                            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg sm:rounded-md text-[#64748b] hover:bg-[#fef2f2] hover:text-[#dc2626] active:scale-[0.94] flex items-center justify-center shrink-0 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)]"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <label
                  htmlFor="anamnesis"
                  className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1b72b8]" />
                  <span>Relato clínico e ocupacional (anamnese)</span>
                </label>
                <textarea
                  id="anamnesis"
                  rows={6}
                  required
                  className="input-field resize-y leading-relaxed"
                  value={anamnesis}
                  onChange={(e) => setAnamnesis(e.target.value)}
                  placeholder="Informe a função exercida, queixas principais, datas relevantes, histórico laboral e eventuais afastamentos ou acidentes..."
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 justify-end pt-4 border-t border-[#e2e8f0]">
                <Link
                  href="/partner/dashboard"
                  className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary btn-label-stack w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold disabled:opacity-55"
                >
                  <span
                    className={`inline-flex items-center gap-2 ${
                      loading ? 'invisible' : 'visible'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Enviar atendimento</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 ${
                      loading ? 'visible' : 'invisible'
                    }`}
                  >
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Enviando dossiê...</span>
                  </span>
                </button>
              </div>
            </div>
          </form>

          {/* Guia lateral */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-8">
            <div className="surface-sheet rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#0f172a]">
                O que acontece após o envio
              </h2>
              <ol className="space-y-3.5 text-xs text-[#475569]">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#ebf3fc] border border-[#c7ddf7] text-[#124e82] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <p className="leading-relaxed">
                    <strong className="text-[#0f172a]">Triagem automática:</strong> os PDFs
                    e imagens são lidos e estruturados em uma minuta preliminar para o perito.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#ebf3fc] border border-[#c7ddf7] text-[#124e82] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <p className="leading-relaxed">
                    <strong className="text-[#0f172a]">Análise médica:</strong> o médico
                    perito da Ecoclinic audita os anexos originais, revisa CIDs e redige o
                    parecer final.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <p className="leading-relaxed">
                    <strong className="text-[#0f172a]">Liberação em PDF:</strong> assim que
                    homologado com certificado A1, o PDF timbrado fica disponível no seu painel.
                  </p>
                </li>
              </ol>
            </div>

            <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 text-xs text-[#475569] leading-relaxed space-y-1.5">
              <p className="font-bold text-[#0f172a] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0b8765]" />
                <span>Dica para melhor leitura</span>
              </p>
              <p>
                Prefira PDFs originais ou fotos nítidas e bem iluminadas de laudos, receitas e
                exames para acelerar a triagem médica.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
