import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { notFound, redirect } from 'next/navigation';
import ReviewClient from '@/components/ReviewClient';
import Link from 'next/link';
import { ArrowLeft, Stethoscope, Building2, UserCheck, Calendar } from 'lucide-react';
import { unstable_noStore as noStore } from 'next/cache';
import { formatCnpj, formatCrm } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  noStore();

  const user = await getCurrentUser();
  if (!user || user.role !== 'DOCTOR') {
    redirect('/login?role=DOCTOR');
  }

  const { id: caseId } = await params;

  const caseData = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      partner: true,
      documents: true,
      report: true,
    },
  });

  if (!caseData || caseData.status !== 'PENDING_REVIEW' || !caseData.report) {
    notFound();
  }

  const serializedReport = {
    id: caseData.report.id,
    finalContent: caseData.report.finalContent,
    suggestedCIDs: caseData.report.suggestedCIDs,
    causalNexus: caseData.report.causalNexus,
  };

  const serializedCase = {
    id: caseData.id,
    patientName: caseData.patientName,
    anamnesis: caseData.anamnesis,
    createdAt: caseData.createdAt.toISOString(),
    partner: {
      id: caseData.partner.id,
      name: caseData.partner.name,
      tradeName: caseData.partner.tradeName,
      cnpj: caseData.partner.cnpj,
      email: caseData.partner.email,
      phone: caseData.partner.phone,
    },
    documents: caseData.documents.map((doc) => ({
      id: doc.id,
      type: doc.type,
      url: doc.url,
      createdAt: doc.createdAt.toISOString(),
    })),
  };

  const serializedDoctor = {
    name: user.name,
    crm: user.crm,
  };

  return (
    <div className="flex-1 w-full bg-[#eef3f9] px-3 sm:px-6 pt-4 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] lg:px-8 lg:py-6">
      <div className="max-w-[1600px] mx-auto space-y-4 sm:space-y-5">
        <div>
          <Link
            href="/doctor/dashboard"
            className="inline-flex items-center gap-2 py-1 min-h-[36px] text-sm font-semibold text-[#425466] hover:text-[#0f4c81] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a fila pericial</span>
          </Link>
        </div>

        <header className="surface-dark-hero rounded-2xl overflow-hidden text-white relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-40"
          />
          <div className="relative z-10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] ring-1 ring-white/25 text-white shadow-[0_6px_16px_-4px_rgba(56,189,248,0.45)] flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h1
                    className="text-base sm:text-xl font-extrabold text-white tracking-[-0.02em] [overflow-wrap:anywhere] sm:truncate"
                    title={caseData.patientName}
                  >
                    {caseData.patientName}
                  </h1>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-lg bg-white/12 border border-white/20 text-[#e0f2fe] tabular-nums shrink-0">
                    #{caseData.id.slice(-6).toUpperCase()}
                  </span>
                </div>
                <div className="text-xs sm:text-[13px] text-[#cfe4fa] flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white min-w-0 max-w-full">
                    <Building2 className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
                    <span className="truncate">
                      {caseData.partner.tradeName ||
                        caseData.partner.name ||
                        'Empresa parceira'}
                    </span>
                  </span>
                  {caseData.partner.cnpj && (
                    <span className="font-mono text-xs text-[#b8d4f0] tabular-nums whitespace-nowrap">
                      CNPJ {formatCnpj(caseData.partner.cnpj)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#b8d4f0] tabular-nums whitespace-nowrap">
                    <Calendar className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
                    Enviado em {new Date(caseData.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full sm:w-auto bg-white/10 border border-white/20 backdrop-blur-xs px-4 py-2.5 rounded-xl flex items-center gap-3 shrink-0 self-stretch sm:self-start lg:self-auto">
              <div className="w-8 h-8 rounded-lg bg-[#059669]/30 border border-[#6ee7b7]/40 text-[#6ee7b7] flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#9cb7d4] leading-tight">
                  Perito responsável
                </p>
                <p className="text-sm font-bold text-white leading-tight mt-0.5">
                  {user.name}
                </p>
                <p className="text-xs font-mono font-semibold text-[#7dd3fc] leading-tight mt-0.5">
                  {formatCrm(user.crm, 'CRM ativo')}
                </p>
              </div>
            </div>
          </div>
        </header>

        <ReviewClient
          caseData={serializedCase}
          reportData={serializedReport}
          doctor={serializedDoctor}
        />
      </div>
    </div>
  );
}
