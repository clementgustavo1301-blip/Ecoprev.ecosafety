import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  Plus,
  Building2,
  Mail,
} from 'lucide-react';
import { unstable_noStore as noStore } from 'next/cache';
import { formatCnpj, formatNumberPt } from '@/lib/format';
import PartnerCasesSection, {
  PartnerCaseItem,
} from '@/components/PartnerCasesSection';

export const dynamic = 'force-dynamic';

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
  const companyLabel = user.tradeName || user.name || 'Empresa parceira';

  const serializedCases: PartnerCaseItem[] = cases.map((c) => ({
    id: c.id,
    patientName: c.patientName,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
    documentsCount: c.documents.length,
    signatureType: c.report?.signatureType ?? null,
    signatureCode: c.report?.signatureCode ?? null,
  }));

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
                Portal do parceiro
              </span>
              <h1 className="text-2xl sm:text-[32px] font-extrabold text-white tracking-[-0.025em] leading-tight">
                Meus atendimentos
              </h1>
              <div className="text-xs sm:text-sm text-[#d4e7fb] flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5">
                <span className="font-semibold text-white inline-flex items-center gap-1.5 min-w-0 max-w-full">
                  <Building2 className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span className="truncate" title={companyLabel}>
                    {companyLabel}
                  </span>
                </span>
                {user.cnpj && (
                  <span className="font-mono text-[11.5px] bg-white/12 border border-white/20 px-2.5 py-0.5 rounded-lg text-[#e0f2fe] whitespace-nowrap tabular-nums">
                    CNPJ {formatCnpj(user.cnpj)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[#b8d4f0] [overflow-wrap:anywhere]">
                  <Mail className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
                  {user.email}
                </span>
              </div>
            </div>

            <Link
              href="/partner/new-case"
              className="btn-hero-light w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-bold px-5 py-2.5 min-h-[44px] rounded-xl shrink-0 self-stretch sm:self-start md:self-auto"
            >
              <Plus className="w-4 h-4 text-[#1b72b8]" strokeWidth={2.6} />
              <span>Novo atendimento</span>
            </Link>
          </div>
        </header>

        {/* 3 KPI cards independentes com faixa superior e ícones gradientes */}
        <section
          aria-label="Resumo dos atendimentos"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4"
        >
          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#1e3a8a] via-[#2563eb] to-[#60a5fa]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#eff6ff]/50 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#425466]">
                  Total registrado
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#071a2f] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(totalCases)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Protocolos abertos</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] text-white shadow-[0_8px_18px_-4px_rgba(37,99,235,0.45)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <FolderKanban className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#fcd34d]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#fffbeb]/70 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#92400e]">
                  Em processamento
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#b45309] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(inProgressCases)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Em triagem ou revisão médica</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#d97706] to-[#f59e0b] text-white shadow-[0_8px_18px_-4px_rgba(217,119,6,0.42)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="surface-sheet rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#0f766e] via-[#059669] to-[#34d399]" />
            <div className="p-4 sm:p-6 flex items-start justify-between gap-4 bg-gradient-to-br from-[#ecfdf5]/70 to-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#065f46]">
                  Homologados
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-[#059669] mt-1.5 tracking-[-0.03em] tabular-nums">
                  {formatNumberPt(completedCases)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Prontos para download em PDF</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#059669] text-white shadow-[0_8px_18px_-4px_rgba(5,150,105,0.42)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>
        </section>

        {/* Histórico interativo com busca e filtro */}
        <PartnerCasesSection cases={serializedCases} />
      </div>
    </div>
  );
}
