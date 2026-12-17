import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const cleanCode = decodeURIComponent(code || '').trim().toUpperCase();

    if (!cleanCode) {
      return NextResponse.json({ valid: false, error: 'Código de verificação inválido.' }, { status: 400 });
    }

    const report = await prisma.report.findUnique({
      where: { signatureCode: cleanCode },
      select: {
        id: true,
        caseId: true,
        signedAt: true,
        signedByDoctorName: true,
        signedByDoctorCrm: true,
        signatureType: true,
        signatureHash: true,
        signatureCode: true,
        certificateSubject: true,
        certificateIssuer: true,
        certificateSerial: true,
        certificateThumbprint: true,
        certificateValidTo: true,
        case: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            partner: {
              select: {
                tradeName: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!report || report.case.status !== 'COMPLETED') {
      return NextResponse.json(
        {
          valid: false,
          error: 'Nenhum laudo homologado encontrado para este código de verificação.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      valid: true,
      protocol: report.caseId.slice(-8).toUpperCase(),
      signatureCode: report.signatureCode,
      signatureType: report.signatureType || 'SIMPLE_ELECTRONIC',
      signedAt: report.signedAt,
      doctorName: report.signedByDoctorName,
      doctorCrm: report.signedByDoctorCrm,
      partnerName: report.case.partner?.tradeName || report.case.partner?.name || 'Empresa Parceira',
      signatureHash: report.signatureHash,
      certificate: report.certificateSubject
        ? {
            subject: report.certificateSubject,
            issuer: report.certificateIssuer,
            serialNumber: report.certificateSerial,
            thumbprintSha256: report.certificateThumbprint,
            validTo: report.certificateValidTo,
          }
        : null,
    });
  } catch (error: any) {
    console.error('[Verify Report] Error:', error);
    return NextResponse.json({ valid: false, error: 'Erro interno na verificação.' }, { status: 500 });
  }
}
