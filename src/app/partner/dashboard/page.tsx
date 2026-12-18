import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  FileText,
  Plus,
  Building2,
  Paperclip,
  ShieldCheck,
  FileKey2,
  ExternalLink,
  Download,
} from 'lucide-react';
import { unstable_noStore as noStore } from 'next/cache';
import { formatCnpj, formatCountPt, formatNumberPt } from '@/lib/format';

export const dynamic = 'force-dynamic';

function getStatusBadge(status: string) {
  switch (status) {
    case 'PENDING_DOCS':
      return (
        <span
          title="Aguardando o envio de documentos complementares para iniciar a análise."
          className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1]"
        >
          Pendente
        </span>
      );
    case 'PROCESSING_AI':
      return (
        <span
          title="Os documentos estão sendo lidos e organizados para o médico perito."
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#ebf3fc] text-[#124e82] border border-[#c7ddf7]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#1b72b8] animate-pulse" />
          Em triagem
        </span>
      );
    case 'PENDING_REVIEW':
      return (
        <span
          title="A minuta está na fila do médico perito para avaliação e assinatura digital."
          className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#fffbeb] text-[#b45309] border border-[#fde68a]"
        >
          Revisão médica
        </span>
      );
    case 'COMPLETED':
      return (
        <span
          title="O laudo foi homologado pelo perito e está pronto para download."
          className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]"
        >
          Homologado
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1]">
          {status}
        </span>
      );
  }
}

export default async function PartnerDashboard() {
  noStore();
  const user = await getCurrentUser();

  if (!user || user.role !== 'PARTNER') {
    redirect('/login?role=PARTNER');
  }

  if (user.mustChangePassword || !user.cnpj) {
    redirect('/?role=PARTNER&onboarding=true');
  }

  const cases = await prisma.case.findMany({
    where: { partnerId: user.id },
    include: {
      documents: { select: { id: true } },
      report: {
        select: {
          signatureType: true,
          signatureCode: true,
          signedAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalCases = cases.length;
  const inProgressCases = cases.filter((c) => c.status !== 'COMPLETED').length;
  const completedCases = cases.filter((c) => c.status === 'COMPLETED').length;

  return (
    <div className="min-h-screen w-full bg-[#f3f6fa] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#0f172a] tracking-[-0.02em]">
              Meus atendimentos
            </h1>
            <p className="text-sm text-[#475569] flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-semibold text-[#0f172a] inline-flex items-center gap-1.5 min-w-0 max-w-full">
                <Building2 className="w-4 h-4 text-[#1b72b8] shrink-0" />
                <span
                  className="truncate"
                  title={user.tradeName || user.name || 'Empresa parceira'}
                >
                  {user.tradeName || user.name || 'Empresa parceira'}
                </span>
              </span>
              {user.cnpj && (
                <span className="font-mono text-xs bg-white border border-[#0f172a]/[0.09] px-2 py-0.5 rounded-md text-[#124e82] whitespace-nowrap">
                  CNPJ {formatCnpj(user.cnpj)}
                </span>
              )}
              <span className="text-[#64748b] [overflow-wrap:anywhere]">{user.email}</span>
            </p>
          </div>

          <Link
            href="/partner/new-case"
            className="btn-primary inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl shrink-0 self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Novo atendimento</span>
          </Link>
        </header>

        {/* Indicadores */}
        <section
          aria-label="Resumo dos atendimentos"
          className="surface-sheet rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#0f172a]/[0.07]"
        >
          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">Total registrado</p>
              <p className="text-3xl font-extrabold text-[#0f172a] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(totalCases)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">Protocolos abertos</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f1f5f9] border border-[#dce4ee] text-[#334155] flex items-center justify-center shrink-0">
              <FolderKanban className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">Em processamento</p>
              <p className="text-3xl font-extrabold text-[#b45309] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(inProgressCases)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">Em triagem ou revisão médica</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-[#b45309] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">Homologados</p>
              <p className="text-3xl font-extrabold text-[#0b8765] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(completedCases)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">Prontos para download em PDF</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] text-[#0b8765] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Histórico de atendimentos */}
        <section className="surface-sheet rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0f172a]">
              Histórico de protocolos
            </h2>
            <span className="text-xs font-semibold text-[#475569] bg-white border border-[#0f172a]/[0.09] px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap">
              {formatCountPt(cases.length, 'registro', 'registros')}
            </span>
          </div>

          {cases.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#0f172a]">
                Nenhum atendimento cadastrado ainda
              </p>
              <p className="text-xs text-[#64748b] mt-1 mb-5">
                Envie o relato e os documentos do colaborador para iniciar a análise pericial.
              </p>
              <Link
                href="/partner/new-case"
                className="btn-primary inline-flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                <span>Cadastrar primeiro atendimento</span>
              </Link>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs font-semibold text-[#475569] bg-[#f8fafc] border-b border-[#e2e8f0]">
                    <tr>
                      <th className="px-6 py-3.5">Abertura</th>
                      <th className="px-6 py-3.5">Colaborador e protocolo</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Documento final</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f7]">
                    {cases.map((c) => {
                      const isIcp = c.report?.signatureType === 'A1_ICP_BRASIL';
                      const isA1 = isIcp || c.report?.signatureType === 'A1_SELF_SIGNED';
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-[#f8fbff] transition-colors"
                        >
                          <td className="px-6 py-4 text-[#475569] whitespace-nowrap text-[13px] tabular-nums">
                            {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#0f172a] [overflow-wrap:anywhere]">
                              {c.patientName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="font-mono text-xs text-[#64748b] tabular-nums">
                                #{c.id.slice(-6).toUpperCase()}
                              </span>
                              {c.documents.length > 0 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#475569] bg-[#f1f5f9] border border-[#dce4ee] px-2 py-0.5 rounded-md tabular-nums">
                                  <Paperclip className="w-3 h-3 text-[#64748b] shrink-0" />
                                  {formatCountPt(c.documents.length, 'anexo', 'anexos')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              {getStatusBadge(c.status)}
                              {c.status === 'COMPLETED' && isA1 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-semibold text-[#124e82] bg-[#ebf3fc] border border-[#c7ddf7] px-2 py-0.5 rounded-md">
                                  {isIcp ? (
                                    <ShieldCheck className="w-3 h-3 text-[#0b8765]" />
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
                                {c.report?.signatureCode && (
                                  <Link
                                    href={`/verificar/${encodeURIComponent(c.report.signatureCode)}`}
                                    target="_blank"
                                    className="btn-secondary inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg"
                                    title="Verificar autenticidade do laudo"
                                  >
                                    <ExternalLink className="w-3 h-3 text-[#64748b]" />
                                    <span>Validar</span>
                                  </Link>
                                )}
                                <Link
                                  href={`/api/report/download/${c.id}`}
                                  target="_blank"
                                  className="btn-tint inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg"
                                >
                                  <Download className="w-3.5 h-3.5 text-[#1b72b8]" />
                                  <span>Baixar PDF</span>
                                </Link>
                              </div>
                            ) : (
                              <span className="text-xs text-[#64748b]">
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
              <div className="md:hidden divide-y divide-[#e2e8f0]">
                {cases.map((c) => (
                  <div key={c.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0f172a] text-sm [overflow-wrap:anywhere]">
                          {c.patientName}
                        </p>
                        <p className="text-xs text-[#64748b] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span className="font-mono">
                            #{c.id.slice(-6).toUpperCase()}
                          </span>
                          <span>
                            {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                          <span>
                            {formatCountPt(c.documents.length, 'anexo', 'anexos')}
                          </span>
                        </p>
                      </div>
                      {getStatusBadge(c.status)}
                    </div>

                    {c.status === 'COMPLETED' && (
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/api/report/download/${c.id}`}
                          target="_blank"
                          className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar PDF</span>
                        </Link>
                        {c.report?.signatureCode && (
                          <Link
                            href={`/verificar/${encodeURIComponent(c.report.signatureCode)}`}
                            target="_blank"
                            className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-semibold px-3 py-2 rounded-xl"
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
      </div>
    </div>
  );
}
