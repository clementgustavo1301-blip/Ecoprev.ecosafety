import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { notFound, redirect } from 'next/navigation';
import ReviewClient from '@/components/ReviewClient';
import Link from 'next/link';
import { ArrowLeft, Stethoscope, Building2, UserCheck } from 'lucide-react';

import { unstable_noStore as noStore } from 'next/cache';
export const dynamic = 'force-dynamic';

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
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
      report: true
    }
  });

  if (!caseData || caseData.status !== 'PENDING_REVIEW' || !caseData.report) {
    notFound();
  }

  // Serialize dates to prevent SSR hydration mismatches
  const serializedCase = {
    ...caseData,
    createdAt: caseData.createdAt.toISOString(),
    updatedAt: caseData.updatedAt.toISOString(),
    partner: {
      ...caseData.partner,
      createdAt: caseData.partner.createdAt.toISOString(),
      updatedAt: caseData.partner.updatedAt.toISOString(),
    },
    documents: caseData.documents.map(doc => ({
      ...doc,
      createdAt: doc.createdAt.toISOString(),
    })),
    report: caseData.report ? {
      ...caseData.report,
      createdAt: caseData.report.createdAt.toISOString(),
      updatedAt: caseData.report.updatedAt.toISOString(),
      signedAt: caseData.report.signedAt ? caseData.report.signedAt.toISOString() : null,
    } : null,
  };

  return (
    <div className="p-4 md:p-8 min-h-screen w-full bg-[#0a0a0a]">
      <div className="max-w-[1560px] mx-auto">
        <div className="mb-6">
          <Link 
            href="/doctor/dashboard" 
            className="inline-flex items-center gap-2 text-sm text-[#737373] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a fila pericial
          </Link>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-[#141414] border border-[#1e1e1e] p-5 rounded-xl shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#10a37f]/10 border border-[#10a37f]/20 flex items-center justify-center shrink-0">
              <Stethoscope className="w-6 h-6 text-[#10a37f]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">
                  Homologação Pericial: {caseData.patientName}
                </h1>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#a3a3a3]">
                  #{caseData.id.slice(-6).toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-[#737373] flex flex-wrap items-center gap-2 mt-1">
                <span className="text-[#a3a3a3] font-medium flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#eab308]" />
                  {caseData.partner.tradeName || caseData.partner.name || 'Empresa Parceira'}
                </span>
                {caseData.partner.cnpj && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-xs text-[#737373]">CNPJ: {caseData.partner.cnpj}</span>
                  </>
                )}
                <span>•</span>
                <span>Enviado em {new Date(caseData.createdAt).toLocaleDateString('pt-BR')}</span>
              </p>
            </div>
          </div>
          <div className="text-left md:text-right bg-[#0f0f0f] border border-[#222] p-3 rounded-lg">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#737373] mb-0.5 flex items-center md:justify-end gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#10a37f]" />
              Perito Médico Responsável
            </p>
            <p className="text-sm font-semibold text-white">{user.name}</p>
            <p className="text-xs text-[#10a37f] font-mono">{user.crm ? `CRM: ${user.crm}` : 'CRM Ativo'}</p>
          </div>
        </div>
        
        <ReviewClient caseData={serializedCase} reportData={caseData.report} doctor={user} />
      </div>
    </div>
  );
}
