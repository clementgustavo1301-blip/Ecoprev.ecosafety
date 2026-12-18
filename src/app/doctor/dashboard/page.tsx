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
import { formatCountPt, formatCrm, formatNumberPt } from '@/lib/format';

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
    <div className="min-h-screen w-full bg-[#f3f6fa] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#0f172a] tracking-[-0.02em]">
              Fila pericial
            </h1>
            <p className="text-sm text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-[#0f172a] inline-flex items-center gap-1.5 min-w-0">
                <Stethoscope className="w-4 h-4 text-[#1b72b8] shrink-0" />
                <span className="truncate" title={user.name || undefined}>
                  {user.name}
                </span>
              </span>
              <span className="font-mono text-xs bg-white border border-[#0f172a]/[0.09] px-2 py-0.5 rounded-md text-[#124e82] whitespace-nowrap">
                {formatCrm(user.crm, 'Médico Perito')}
              </span>
              <span>{user.specialty || 'Medicina do Trabalho'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/doctor/settings"
              className={`inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold border active:scale-[0.97] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] ${
                certValid
                  ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46] hover:bg-[#d1fae5]'
                  : certExpired
                  ? 'bg-[#fef2f2] border-[#fecaca] text-[#b91c1c] hover:bg-[#fee2e2]'
                  : 'bg-[#fffbeb] border-[#fde68a] text-[#92400e] hover:bg-[#fef3c7]'
              }`}
            >
              {certValid ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#0b8765]" />
                  <span>
                    {certificate?.isIcpBrasil
                      ? 'Certificado A1 ICP-Brasil ativo'
                      : 'Certificado A1 ativo'}
                  </span>
                </>
              ) : certExpired ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-[#dc2626]" />
                  <span>Certificado A1 expirado — renovar</span>
                </>
              ) : (
                <>
                  <FileKey2 className="w-4 h-4 text-[#b45309]" />
                  <span>Configurar certificado A1</span>
                </>
              )}
            </Link>
          </div>
        </header>

        {/* Faixa de indicadores */}
        <section
          aria-label="Resumo da fila"
          className="surface-sheet rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#0f172a]/[0.07]"
        >
          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">
                Aguardando revisão
              </p>
              <p className="text-3xl font-extrabold text-[#b45309] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(casesReadyToReview)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">
                Minutas prontas para homologação
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-[#b45309] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">
                Em triagem pela IA
              </p>
              <p className="text-3xl font-extrabold text-[#1b72b8] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(casesProcessing)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">
                Lendo PDFs e estruturando laudo
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">
                Laudos homologados
              </p>
              <p className="text-3xl font-extrabold text-[#0b8765] mt-1.5 tracking-[-0.03em] tabular-nums">
                {formatNumberPt(totalCompletedCount)}
              </p>
              <p className="text-xs text-[#64748b] mt-1">
                Assinados e liberados ao parceiro
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] text-[#0b8765] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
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
                            <p className="font-semibold text-[#0f172a] [overflow-wrap:anywhere]">
                              {c.patientName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="font-mono text-xs text-[#64748b] tabular-nums">
                                #{c.id.slice(-6).toUpperCase()}
                              </span>
                              {c.documents.length > 0 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#124e82] bg-[#ebf3fc] border border-[#c7ddf7] px-2 py-0.5 rounded-md tabular-nums">
                                  <Paperclip className="w-3 h-3 text-[#1b72b8] shrink-0" />
                                  {formatCountPt(c.documents.length, 'anexo', 'anexos')}
                                </span>
                              )}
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
                                className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg"
                              >
                                <span>Revisar laudo</span>
                                <ArrowRight className="w-3.5 h-3.5" />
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
                          <p className="font-bold text-[#0f172a] text-sm">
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
                          className="btn-primary w-full inline-flex items-center justify-center text-xs font-semibold px-4 py-2.5 rounded-xl"
                        >
                          Revisar laudo
                        </Link>
                      ) : (
                        <div className="w-full text-center bg-[#f1f5f9] border border-[#dce4ee] text-[#64748b] text-xs font-medium px-4 py-2.5 rounded-xl">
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
                          <p className="font-semibold text-[#0f172a] [overflow-wrap:anywhere]">
                            {c.patientName}
                          </p>
                          <p className="font-mono text-xs text-[#64748b] mt-0.5 tabular-nums">
                            #{c.id.slice(-6).toUpperCase()}
                          </p>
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
                        className="btn-tint flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1b72b8]" />
                        <span>Abrir PDF</span>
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
