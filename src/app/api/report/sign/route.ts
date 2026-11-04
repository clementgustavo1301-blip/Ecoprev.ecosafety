import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { caseId, content } = await req.json();

    const doctor = await getCurrentUser();
    if (!doctor || doctor.role !== 'DOCTOR') {
      return NextResponse.json({ 
        error: "Acesso negado: apenas médicos peritos têm permissão para assinar laudos." 
      }, { status: 403 });
    }

    if (!caseId) {
      return NextResponse.json({ error: "ID do caso é obrigatório." }, { status: 400 });
    }

    await prisma.report.update({
      where: { caseId },
      data: {
        finalContent: content,
        signedAt: new Date(),
        signedByDoctorName: doctor.name || 'Dr. Médico Perito',
        signedByDoctorCrm: doctor.crm || 'CRM Não Informado'
      }
    });

    await prisma.case.update({
      where: { id: caseId },
      data: { status: 'COMPLETED' }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Sign error:', error);
    return NextResponse.json({ error: "Failed to sign report" }, { status: 500 });
  }
}
