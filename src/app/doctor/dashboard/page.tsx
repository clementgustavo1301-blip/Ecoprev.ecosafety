import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Clock,
  CheckCircle2,
  Paperclip,
  FileKey2,
  FileText,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ExternalLink,
  Stethoscope,
  ArrowRight,
} from 'lucide-react';
import { unstable_noStore as noStore } from 'next/cache';
import {
  formatCountPt,
  formatCrm,
  formatNumberPt,
  getAvatarTone,
  getInitials,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

function getProgress(status: string) {
  if (status === 'PENDING_DOCS') {
    return {
      pct: 25,
      label: 'Docs pendentes',
      bar: 'bg-[#94a3b8]',
      pill: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]',
    };
  }
  if (status === 'PROCESSING_AI') {
    return {
      pct: 50,
      label: 'Em triagem IA',
      bar: 'bg-[#6ca1ff]',
      pill: 'bg-[#ebf3fc] text-[#124e82] border-[#c7ddf7]',
    };
  }
  if (status === 'PENDING_REVIEW') {
    return {
      pct: 75,
      label: 'Pronto para revisão',
      bar: 'bg-[#d97706]',
      pill: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]',
    };
  }
  return {
    pct: 100,
    label: 'Homologado',
    bar: 'bg-[#0b8765]',
    pill: 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]',
  };
}

function getSignatureBadge(signatureType?: string | null) {
  if (signatureType === 'A1_ICP_BRASIL') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]">
        <ShieldCheck className="w-3 h-3 text-[#0b8765] shrink-0" />
        ICP-Brasil A1
      </span>
    );
  }
  if (signatureType === 'A1_SELF_SIGNED') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#ebf3fc] text-[#124e82] border border-[#c7ddf7]">
        <FileKey2 className="w-3 h-3 text-[#1b72b8] shrink-0" />
        Certificado A1
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f5f9] text-[#475569] border border-[#dce4ee]">
      Eletrônica
    </span>
  );
}

export default async function DoctorDashboard() {
  noStore();
  const user = await getCurrentUser();

  if (!user || user.role !== 'DOCTOR') {
    redirect('/login?role=DOCTOR');
  }

  if (
    user.mustChangePassword ||
    !user.crm ||
    user.crm.toUpperCase() === 'CRM/SP A DEFINIR'
  ) {
    redirect('/?role=DOCTOR&onboarding=true');
  }

  const [pendingCases, completedCases, totalCompletedCount, certificate] =
    await Promise.all([
      prisma.case.findMany({
        where: { status: { in: ['PENDING_REVIEW', 'PROCESSING_AI'] } },
        include: { partner: true, documents: { select: { id: true } } },
        orderBy: { updatedAt: 'asc' },
      }),
      prisma.case.findMany({
        where: { status: 'COMPLETED' },
        include: {
          partner: true,
          report: {
            select: {
              signedAt: true,
              signatureType: true,
              signatureCode: true,
              signedByDoctorName: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: 15,
      }),
      prisma.case.count({ where: { status: 'COMPLETED' } }),
      prisma.doctorCertificate.findUnique({
        where: { userId: user.id },
        select: {
          isActive: true,
          isIcpBrasil: true,
          validTo: true,
          issuerCn: true,
        },
      }),
    ]);

  const casesReadyToReview = pendingCases.filter(
    (c) => c.status === 'PENDING_REVIEW'
  ).length;
  const casesProcessing = pendingCases.filter(
    (c) => c.status === 'PROCESSING_AI'
  ).length;

  const certValid = Boolean(
    certificate && certificate.isActive && new Date() <= certificate.validTo
  );
  const certExpired = Boolean(certificate && new Date() > certificate.validTo);

  return (
    <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
        {/* Banner de cabeçalho midnight navy */}
        <header className="surface-dark-hero rounded-2xl p-5 sm:p-7 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-56 opacity-25"
          >
            <div className="h-2.5 w-[60%] ml-auto bg-[#d5e4ff] rounded-l-full" />
            <div className="h-2.5 w-[80%] ml-auto bg-[#99beff] rounded-l-full" />
            <div className="h-2.5 w-full bg-[#6ca1ff] rounded-tl-full" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Ecoclinic · Perícia Médica
              </span>
              <h1 className="text-2xl sm:text-[32px] font-extrabold text-white tracking-[-0.025em] leading-tight">
                Fila pericial
              </h1>
              <div className="text-xs sm:text-sm text-[#d4e7fb] flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-0.5">
                <span className="font-semibold text-white inline-flex items-center gap-1.5 min-w-0">
                  <Stethoscope className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span className="truncate" title={user.name || undefined}>
                    {user.name}
                  </span>
                </span>
                <span className="font-mono text-[11.5px] bg-white/12 border border-white/20 px-2.5 py-0.5 rounded-lg text-[#e0f2fe] whitespace-nowrap">
                  {formatCrm(user.crm, 'Médico Perito')}
                </span>
                <span className="text-[#b8d4f0]">
                  {user.specialty || 'Medicina do Trabalho'}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/doctor/settings"
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold border backdrop-blur-xs active:scale-[0.97] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] ${
                  certValid
                    ? 'bg-[#059669]/25 border-[#6ee7b7]/45 text-[#ecfdf5] hover:bg-[#059669]/35'
                    : certExpired
                    ? 'bg-[#ef4444]/25 border-[#fca5a5]/50 text-[#fef2f2] hover:bg-[#ef4444]/35'
                    : 'bg-[#f59e0b]/25 border-[#fcd34d]/50 text-[#fffbeb] hover:bg-[#f59e0b]/35'
                }`}
              >
                {certValid ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#6ee7b7]" />
                    <span>
                      {certificate?.isIcpBrasil
                        ? 'Certificado A1 ICP-Brasil ativo'
                        : 'Certificado A1 ativo'}
                    </span>
                  </>
                ) : certExpired ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-[#fca5a5]" />
                    <span>Certificado A1 expirado — renovar</span>
                  </>
                ) : (
                  <>
                    <FileKey2 className="w-4 h-4 text-[#fcd34d]" />
                    <span>Configurar certificado A1</span>
                  </>
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* 3 KPI cards independentes com faixa superior e ícones gradientes */}
        <section
          aria-label="Resumo da fila"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4"
        >
          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#fcd34d]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#fffbeb]/70 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#92400e]">
                  Aguardando revisão
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#b45309] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(casesReadyToReview)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">
                  Minutas prontas para homologação
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#d97706] to-[#f59e0b] text-white shadow-[0_8px_18px_-4px_rgba(217,119,6,0.42)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#0c4a6e] via-[#1b72b8] to-[#38bdf8]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#f0f9ff]/75 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#0c4a6e]">
                  Em triagem pela IA
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#0284c7] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(casesProcessing)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">
                  Lendo PDFs e estruturando laudo
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1b72b8] to-[#0284c7] text-white shadow-[0_8px_18px_-4px_rgba(2,132,199,0.45)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#0f766e] via-[#059669] to-[#34d399]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#ecfdf5]/70 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#065f46]">
                  Laudos homologados
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#059669] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(totalCompletedCount)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">
                  Assinados e liberados ao parceiro
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#059669] text-white shadow-[0_8px_18px_-4px_rgba(5,150,105,0.42)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>
        </section>

        {/* Fila de Homologação Pendente */}
        <section className="surface-sheet rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0f172a]">
                Atendimentos pendentes de revisão
              </h2>
              <p className="text-xs text-[#64748b]">
                Ordenados do mais antigo para o mais recente
              </p>
            </div>
            <span className="text-xs font-semibold text-[#475569] bg-white border border-[#0f172a]/[0.09] px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap">
              {formatNumberPt(pendingCases.length)} na fila
            </span>
          </div>

          {pendingCases.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0] text-[#0b8765] flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#0f172a]">
                Nenhum caso pendente no momento
              </p>
              <p className="text-xs text-[#64748b] mt-1">
                Assim que uma empresa enviar um novo atendimento, ele aparecerá aqui.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs font-semibold text-[#475569] bg-[#f8fafc] border-b border-[#e2e8f0]">
                    <tr>
                      <th className="px-6 py-3.5">Atualizado em</th>
                      <th className="px-6 py-3.5">Paciente e protocolo</th>
                      <th className="px-6 py-3.5">Solicitante</th>
                      <th className="px-6 py-3.5">Andamento</th>
                      <th className="px-6 py-3.5 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f7]">
                    {pendingCases.map((c) => {
                      const prog = getProgress(c.status);
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-[#f8fbff] transition-colors"
                        >
                          <td className="px-6 py-4 text-[#475569] whitespace-nowrap text-[13px] tabular-nums">
                            {new Date(c.updatedAt).toLocaleDateString('pt-BR')}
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
                                  <span className="font-mono text-xs text-[#64748b] tabular-nums">
                                    #{c.id.slice(-6).toUpperCase()}
                                  </span>
                                  {c.documents.length > 0 && (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#0f4c81] bg-[#e8f2fc] px-2 py-0.5 rounded-md tabular-nums">
                                      <Paperclip className="w-3 h-3 text-[#1b72b8] shrink-0" />
                                      {formatCountPt(c.documents.length, 'anexo', 'anexos')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td
                            className="px-6 py-4 text-[#475569] text-[13px] max-w-[240px] truncate"
                            title={c.partner?.tradeName || c.partner?.name || 'Não informada'}
                          >
                            {c.partner?.tradeName || c.partner?.name || 'Não informada'}
                          </td>
                          <td className="px-6 py-4">
                            <div className="w-40 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span
                                  className={`font-semibold text-[11px] px-2 py-0.5 rounded-md border whitespace-nowrap ${prog.pill}`}
                                >
                                  {prog.label}
                                </span>
                                <span className="text-[11px] font-mono text-[#64748b] tabular-nums">
                                  {prog.pct}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-[#e2e8f0] rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${prog.bar} rounded-full`}
                                  style={{ width: `${prog.pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            {c.status === 'PENDING_REVIEW' ? (
                              <Link
                                href={`/doctor/review/${c.id}`}
                                className="group btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg"
                              >
                                <span>Revisar laudo</span>
                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 bg-[#f1f5f9] border border-[#dce4ee] text-[#64748b] text-xs font-medium px-3.5 py-2 rounded-lg">
                                Processando IA...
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
                {pendingCases.map((c) => {
                  const prog = getProgress(c.status);
                  return (
                    <div key={c.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-[#0f172a] text-sm [overflow-wrap:anywhere]">
                            {c.patientName}
                          </p>
                          <p className="text-xs text-[#475569] truncate mt-0.5">
                            {c.partner?.tradeName || c.partner?.name || 'Não informada'}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${prog.pill}`}
                        >
                          {prog.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#64748b]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono">
                            #{c.id.slice(-6).toUpperCase()}
                          </span>
                          <span>{new Date(c.updatedAt).toLocaleDateString('pt-BR')}</span>
                          {c.documents.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[#124e82]">
                              <Paperclip className="w-3 h-3" />
                              {c.documents.length}
                            </span>
                          )}
                        </div>
                      </div>

                      {c.status === 'PENDING_REVIEW' ? (
                        <Link
                          href={`/doctor/review/${c.id}`}
                          className="btn-primary w-full inline-flex items-center justify-center text-xs font-semibold px-4 py-2.5 min-h-[44px] rounded-xl"
                        >
                          Revisar laudo
                        </Link>
                      ) : (
                        <div className="w-full text-center bg-[#f1f5f9] border border-[#dce4ee] text-[#64748b] text-xs font-medium px-4 py-2.5 min-h-[44px] flex items-center justify-center rounded-xl">
                          Processando IA...
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Últimos Laudos Homologados */}
        {completedCases.length > 0 && (
          <section className="surface-sheet rounded-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#0f172a]/[0.07] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0f172a]">
                Laudos homologados recentes
              </h2>
              <span className="text-xs text-[#64748b] tabular-nums whitespace-nowrap">
                Exibindo {formatNumberPt(completedCases.length)} de{' '}
                {formatNumberPt(totalCompletedCount)}
              </span>
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs font-semibold text-[#475569] bg-[#f8fafc] border-b border-[#0f172a]/[0.07]">
                  <tr>
                    <th className="px-6 py-3.5">Assinado em</th>
                    <th className="px-6 py-3.5">Paciente e protocolo</th>
                    <th className="px-6 py-3.5">Solicitante</th>
                    <th className="px-6 py-3.5">Assinatura</th>
                    <th className="px-6 py-3.5 text-right">Documento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0f172a]/[0.06]">
                  {completedCases.map((c) => {
                    const partnerLabel = c.partner?.tradeName || c.partner?.name || '—';
                    return (
                      <tr key={c.id} className="hover:bg-[#f8fbff] transition-colors">
                        <td className="px-6 py-4 text-[#475569] whitespace-nowrap text-[13px] tabular-nums">
                          {c.report?.signedAt
                            ? new Date(c.report.signedAt).toLocaleDateString('pt-BR')
                            : '—'}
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
                              <p className="font-mono text-xs text-[#64748b] mt-0.5 tabular-nums">
                                #{c.id.slice(-6).toUpperCase()}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td
                          className="px-6 py-4 text-[#475569] text-[13px] max-w-[240px] truncate"
                          title={partnerLabel}
                        >
                          {partnerLabel}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getSignatureBadge(c.report?.signatureType)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {c.report?.signatureCode && (
                              <Link
                                href={`/verificar/${encodeURIComponent(c.report.signatureCode)}`}
                                target="_blank"
                                className="btn-secondary inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg"
                                title="Abrir página pública de verificação"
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
                              <FileText className="w-3.5 h-3.5 text-[#1b72b8]" />
                              <span>Abrir PDF</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards — laudos homologados */}
            <div className="md:hidden divide-y divide-[#0f172a]/[0.07]">
              {completedCases.map((c) => {
                const partnerLabel = c.partner?.tradeName || c.partner?.name || '—';
                return (
                  <div key={c.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0f172a] text-sm [overflow-wrap:anywhere]">
                          {c.patientName}
                        </p>
                        <p
                          className="text-xs text-[#475569] truncate mt-0.5"
                          title={partnerLabel}
                        >
                          {partnerLabel}
                        </p>
                      </div>
                      {getSignatureBadge(c.report?.signatureType)}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#64748b] tabular-nums">
                      <span className="font-mono">#{c.id.slice(-6).toUpperCase()}</span>
                      <span>
                        {c.report?.signedAt
                          ? new Date(c.report.signedAt).toLocaleDateString('pt-BR')
                          : '—'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/api/report/download/${c.id}`}
                        target="_blank"
                        className="btn-tint flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2.5 min-h-[44px] rounded-xl"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1b72b8]" />
                        <span>Abrir PDF</span>
                      </Link>
                      {c.report?.signatureCode && (
                        <Link
                          href={`/verificar/${encodeURIComponent(c.report.signatureCode)}`}
                          target="_blank"
                          className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-semibold px-3.5 py-2.5 min-h-[44px] rounded-xl"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Validar</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
