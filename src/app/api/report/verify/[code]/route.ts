import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const VALID_CODE_REGEX = /^ECO-\d{4}-[A-F0-9]{8}$/;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const securityHeaders = {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Robots-Tag': 'noindex, nofollow',
  };

  try {
    const { code } = await params;
    let cleanCode = '';
    try {
      cleanCode = decodeURIComponent(code || '').trim().toUpperCase();
    } catch {
      cleanCode = '';
    }

    if (!VALID_CODE_REGEX.test(cleanCode)) {
      return NextResponse.json(
        { valid: false, error: 'Código de verificação inválido.' },
        { status: 400, headers: securityHeaders }
      );
    }

    const report = await prisma.report.findUnique({
      where: { signatureCode: cleanCode },
      select: {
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
        case: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!report || report.case.status !== 'COMPLETED') {
      return NextResponse.json(
        { valid: false, error: 'Assinatura não localizada.' },
        { status: 404, headers: securityHeaders }
      );
    }

    const cleanSubject = report.certificateSubject
      ?.replace(/:\d{11,14}$/, '')
      .trim();

    return NextResponse.json(
      {
        valid: true,
        signatureCode: report.signatureCode,
        signatureType: report.signatureType || 'SIMPLE_ELECTRONIC',
        signedAt: report.signedAt,
        doctorName: report.signedByDoctorName,
        doctorCrm: report.signedByDoctorCrm,
        signatureHash: report.signatureHash,
        certificate: cleanSubject
          ? {
              subject: cleanSubject,
              issuer: report.certificateIssuer,
              serialNumber: report.certificateSerial,
              thumbprintSha256: report.certificateThumbprint,
            }
          : null,
      },
      { status: 200, headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Verify Report] Error:', error);
    return NextResponse.json(
      { valid: false, error: 'Erro interno na verificação.' },
      { status: 500, headers: securityHeaders }
    );
  }
}
