'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Paperclip,
  ShieldCheck,
  FileKey2,
  ExternalLink,
  Download,
  Search,
  X,
} from 'lucide-react';
import { formatCountPt, getAvatarTone, getInitials } from '@/lib/format';

export interface PartnerCaseItem {
  id: string;
  patientName: string;
  status: string;
  createdAt: string;
  documentsCount: number;
  signatureType: string | null;
  signatureCode: string | null;
}

type StatusFilter = 'ALL' | 'IN_PROGRESS' | 'COMPLETED';

function getStatusBadge(status: string) {
  switch (status) {
    case 'PENDING_DOCS':
      return (
        <span
          title="Aguardando o envio de documentos complementares para iniciar a análise."
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f1f5f9] text-[#475569] ring-1 ring-inset ring-[#cbd5e1]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#64748b]" />
          Pendente
        </span>
      );
    case 'PROCESSING_AI':
      return (
        <span
          title="Os documentos estão sendo lidos e organizados para o médico perito."
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e0f2fe] text-[#0c4a6e] ring-1 ring-inset ring-[#7dd3fc]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] animate-pulse" />
          Em triagem
        </span>
      );
    case 'PENDING_REVIEW':
      return (
        <span
          title="A minuta está na fila do médico perito para avaliação."
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fef3c7] text-[#92400e] ring-1 ring-inset ring-[#fcd34d]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#d97706]" />
          Revisão médica
        </span>
      );
    case 'COMPLETED':
      return (
        <span
          title="O laudo foi homologado pelo perito e está pronto para download."
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#d1fae5] text-[#065f46] ring-1 ring-inset ring-[#6ee7b7]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
          Homologado
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f1f5f9] text-[#475569] ring-1 ring-inset ring-[#cbd5e1]">
          {status}
        </span>
      );
  }
}

export default function PartnerCasesSection({ cases }: { cases: PartnerCaseItem[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return cases.filter((c) => {
      if (filter === 'COMPLETED' && c.status !== 'COMPLETED') return false;
      if (filter === 'IN_PROGRESS' && c.status === 'COMPLETED') return false;
      if (!q) return true;
      const protocol = c.id.slice(-6).toLowerCase();
      return c.patientName.toLowerCase().includes(q) || protocol.includes(q);
    });
  }, [cases, query, filter]);

  const filterIndex = filter === 'ALL' ? 0 : filter === 'IN_PROGRESS' ? 1 : 2;

  return (
    <section className="surface-sheet rounded-2xl overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-[#0a192f]/[0.07] bg-[#f6f9fd] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <h2 className="text-base font-extrabold text-[#071a2f] tracking-tight">
            Histórico de protocolos
          </h2>
          <span className="text-xs font-bold text-[#0f4c81] bg-[#e0f2fe] ring-1 ring-inset ring-[#bae6fd] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap">
            {formatCountPt(filtered.length, 'registro', 'registros')}
          </span>
        </div>

        {cases.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#64748b]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar colaborador ou #código"
                aria-label="Buscar atendimento por colaborador ou código"
                className="w-full bg-white border border-[#0a192f]/12 rounded-xl pl-9.5 sm:pl-8.5 pr-9 sm:pr-8 py-2.5 sm:py-1.5 text-sm sm:text-xs text-[#0a192f] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1b72b8] focus:ring-2 focus:ring-[#1b72b8]/15 transition-[border-color,box-shadow]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-5 sm:h-5 rounded-md text-[#64748b] hover:text-[#0a192f] hover:bg-[#f1f5f9] flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filtrar por status"
              className="relative grid grid-cols-3 bg-[#e6eef7] p-0.5 rounded-xl ring-1 ring-inset ring-[#0a192f]/[0.07]"
            >
              <span
                aria-hidden="true"
                style={{ transform: `translateX(${filterIndex * 100}%)` }}
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(33.333%-0.125rem)] rounded-[10px] bg-white shadow-[0_1px_3px_rgba(7,26,47,0.12)] transition-transform duration-200 ease-[var(--ease-out)]"
              />
              {(
                [
                  { id: 'ALL', label: 'Todos' },
                  { id: 'IN_PROGRESS', label: 'Andamento' },
                  { id: 'COMPLETED', label: 'Prontos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`relative z-10 px-2 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs sm:text-[11.5px] font-semibold rounded-[10px] whitespace-nowrap transition-colors duration-150 ${
                    filter === tab.id
                      ? 'text-[#071a2f]'
                      : 'text-[#425466] hover:text-[#071a2f]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {cases.length === 0 ? (
        <div className="py-16 px-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1b72b8] to-[#0284c7] text-white shadow-[0_10px_24px_-6px_rgba(2,132,199,0.45)] flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-[#071a2f]">
            Nenhum atendimento cadastrado ainda
          </p>
          <p className="text-xs sm:text-sm text-[#425466] mt-1 mb-6 max-w-sm mx-auto">
            Envie o relato e os documentos do colaborador para iniciar a análise pericial.
          </p>
          <Link
            href="/partner/new-case"
            className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-2.5 min-h-[44px] rounded-xl"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar primeiro atendimento</span>
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 px-6 text-center space-y-2">
          <p className="text-sm font-bold text-[#071a2f]">Nenhum protocolo encontrado</p>
          <p className="text-xs text-[#64748b]">
            Ajuste o termo pesquisado ou troque o filtro de status.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('ALL');
            }}
            className="btn-secondary text-xs font-semibold px-3.5 py-1.5 rounded-lg mt-1"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748b] bg-[#fafcff] border-b border-[#0a192f]/[0.07]">
                <tr>
                  <th className="px-6 py-3.5">Abertura</th>
                  <th className="px-6 py-3.5">Colaborador e protocolo</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Documento final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0a192f]/[0.06]">
                {filtered.map((c) => {
                  const isIcp = c.signatureType === 'A1_ICP_BRASIL';
                  const isA1 = isIcp || c.signatureType === 'A1_SELF_SIGNED';
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-[#f0f7ff]/70 transition-colors duration-150"
                    >
                      <td className="px-6 py-4 text-[#425466] whitespace-nowrap text-[13px] tabular-nums">
                        {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <span
                            aria-hidden="true"
                            className={`w-9 h-9 rounded-xl ring-1 ring-inset text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${getAvatarTone(
                              c.patientName
                            )}`}
                          >
                            {getInitials(c.patientName)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#071a2f] [overflow-wrap:anywhere] leading-snug">
                              {c.patientName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="font-mono text-[11.5px] font-semibold text-[#64748b] tabular-nums">
                                #{c.id.slice(-6).toUpperCase()}
                              </span>
                              {c.documentsCount > 0 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#0f4c81] bg-[#e8f2fc] px-2 py-0.5 rounded-md tabular-nums">
                                  <Paperclip className="w-3 h-3 text-[#1b72b8] shrink-0" />
                                  {formatCountPt(c.documentsCount, 'anexo', 'anexos')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {getStatusBadge(c.status)}
                          {c.status === 'COMPLETED' && isA1 && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-semibold text-[#0f4c81] bg-[#e0f2fe] ring-1 ring-inset ring-[#bae6fd] px-2 py-0.5 rounded-full">
                              {isIcp ? (
                                <ShieldCheck className="w-3 h-3 text-[#059669]" />
                              ) : (
                                <FileKey2 className="w-3 h-3 text-[#1b72b8]" />
                              )}
                              {isIcp ? 'ICP-Brasil A1' : 'A1'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {c.status === 'COMPLETED' ? (
                          <div className="inline-flex items-center gap-2">
                            {c.signatureCode && (
                              <Link
                                href={`/verificar/${encodeURIComponent(c.signatureCode)}`}
                                target="_blank"
                                className="btn-secondary inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                                title="Verificar autenticidade do laudo"
                              >
                                <ExternalLink className="w-3 h-3 text-[#64748b]" />
                                <span>Validar</span>
                              </Link>
                            )}
                            <Link
                              href={`/api/report/download/${c.id}`}
                              target="_blank"
                              className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Baixar PDF</span>
                            </Link>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-[#64748b]">
                            Em andamento
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-[#0a192f]/[0.07]">
            {filtered.map((c) => (
              <div key={c.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-xl ring-1 ring-inset text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${getAvatarTone(
                        c.patientName
                      )}`}
                    >
                      {getInitials(c.patientName)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-[#071a2f] text-sm [overflow-wrap:anywhere]">
                        {c.patientName}
                      </p>
                      <p className="text-xs text-[#64748b] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                        <span className="font-mono">#{c.id.slice(-6).toUpperCase()}</span>
                        <span>{new Date(c.createdAt).toLocaleDateString('pt-BR')}</span>
                        <span>{formatCountPt(c.documentsCount, 'anexo', 'anexos')}</span>
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(c.status)}
                </div>

                {c.status === 'COMPLETED' && (
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/api/report/download/${c.id}`}
                      target="_blank"
                      className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2.5 min-h-[44px] rounded-xl"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar PDF</span>
                    </Link>
                    {c.signatureCode && (
                      <Link
                        href={`/verificar/${encodeURIComponent(c.signatureCode)}`}
                        target="_blank"
                        className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-semibold px-3.5 py-2.5 min-h-[44px] rounded-xl"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Validar</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
