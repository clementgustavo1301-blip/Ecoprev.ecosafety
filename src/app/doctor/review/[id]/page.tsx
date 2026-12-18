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
    <div className="min-h-screen w-full bg-[#f3f6fa] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      <div className="max-w-[1600px] mx-auto space-y-5">
        <div>
          <Link
            href="/doctor/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#1b72b8] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a fila pericial</span>
          </Link>
        </div>

        <header className="surface-sheet rounded-2xl overflow-hidden">
          <div className="h-1 eco-stripe-bar w-full" />
          <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h1
                    className="text-lg sm:text-xl font-extrabold text-[#0f172a] tracking-[-0.02em] truncate"
                    title={caseData.patientName}
                  >
                    {caseData.patientName}
                  </h1>
                  <span className="font-mono text-xs font-medium px-2 py-0.5 rounded-md bg-[#f1f5f9] border border-[#0f172a]/[0.08] text-[#475569] tabular-nums shrink-0">
                    #{caseData.id.slice(-6).toUpperCase()}
                  </span>
                </div>
                <div className="text-xs sm:text-[13px] text-[#475569] flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#1e293b] min-w-0">
                    <Building2 className="w-3.5 h-3.5 text-[#1b72b8] shrink-0" />
                    <span className="truncate">
                      {caseData.partner.tradeName ||
                        caseData.partner.name ||
                        'Empresa parceira'}
                    </span>
                  </span>
                  {caseData.partner.cnpj && (
                    <span className="font-mono text-xs text-[#64748b] tabular-nums whitespace-nowrap">
                      CNPJ {formatCnpj(caseData.partner.cnpj)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#64748b] tabular-nums whitespace-nowrap">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    Enviado em {new Date(caseData.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#f8fafc] border border-[#dce4ee] px-4 py-2.5 rounded-xl flex items-center gap-3 shrink-0 self-start lg:self-auto">
              <div className="w-8 h-8 rounded-lg bg-[#ecfdf5] border border-[#a7f3d0] text-[#0b8765] flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748b] leading-tight">
                  Perito responsável
                </p>
                <p className="text-sm font-bold text-[#0f172a] leading-tight mt-0.5">
                  {user.name}
                </p>
                <p className="text-xs font-mono font-semibold text-[#1b72b8] leading-tight mt-0.5">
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
