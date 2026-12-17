import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import {
  decryptPfx,
  generateSignatureCode,
  parseAndValidateA1Certificate,
} from '@/lib/certificate';
import { generateAndSignReportPdf } from '@/lib/pdf-signer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { caseId, content, certificatePassword, allowWithoutA1 } = await req.json();

    const doctor = await getCurrentUser();
    if (!doctor || doctor.role !== 'DOCTOR') {
      return NextResponse.json(
        {
          error: 'Acesso negado: apenas médicos peritos têm permissão para assinar laudos.',
        },
        { status: 403 }
      );
    }

    if (!caseId) {
      return NextResponse.json({ error: 'ID do caso é obrigatório.' }, { status: 400 });
    }

    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      include: {
        report: true,
        partner: { select: { name: true, tradeName: true } },
      },
    });

    if (!caseData || !caseData.report) {
      return NextResponse.json({ error: 'Caso ou relatório não encontrado.' }, { status: 404 });
    }

    const doctorName = doctor.name || 'Dr. Médico Perito';
    const doctorCrm = doctor.crm || 'CRM Não Informado';
    const finalText = typeof content === 'string' && content.trim().length > 0
      ? content
      : caseData.report.finalContent || '';
    const signedAt = new Date();
    const signatureCode = generateSignatureCode();

    // Verifica se o médico possui Certificado Digital A1 ativo
    const storedCert = await prisma.doctorCertificate.findUnique({
      where: { userId: doctor.id },
    });

    // ── FLUXO 1: ASSINATURA DIGITAL COM CERTIFICADO A1 (PAdES / PKCS#7) ──
    if (storedCert && storedCert.isActive) {
      if (!certificatePassword || typeof certificatePassword !== 'string') {
        return NextResponse.json(
          {
            error: 'Informe a senha do seu Certificado Digital A1 para assinar criptograficamente o laudo.',
            requiresCertificatePassword: true,
          },
          { status: 400 }
        );
      }

      // 1. Descriptografa o .pfx em memória (AES-256-GCM)
      const pfxBuffer = decryptPfx({
        encryptedPfx: storedCert.encryptedPfx,
        encryptionIv: storedCert.encryptionIv,
        encryptionTag: storedCert.encryptionTag,
      });

      // 2. Valida senha e validade do certificado A1 em tempo real
      let certInfo;
      try {
        certInfo = parseAndValidateA1Certificate(pfxBuffer, certificatePassword);
      } catch (err: any) {
        return NextResponse.json(
          {
            error: err?.message || 'Senha do Certificado Digital A1 incorreta.',
            invalidCertificatePassword: true,
          },
          { status: 400 }
        );
      }

      if (certInfo.isExpired) {
        return NextResponse.json(
          {
            error: `Seu Certificado Digital A1 expirou em ${certInfo.validTo.toLocaleDateString('pt-BR')}. Atualize o arquivo em Configurações antes de assinar.`,
          },
          { status: 400 }
        );
      }

      // 3. Gera URL pública de verificação de autenticidade
      const reqUrl = new URL(req.url);
      const origin = process.env.NEXT_PUBLIC_APP_URL || `${reqUrl.protocol}//${reqUrl.host}`;
      const verificationUrl = `${origin.replace(/\/$/, '')}/verificar/${signatureCode}`;

      // 4. Gera o PDF oficial no timbrado ECOCLINIC e assina criptograficamente (PAdES)
      const { signedPdfBuffer, signatureHash } = await generateAndSignReportPdf({
        caseId: caseData.id,
        patientName: caseData.patientName,
        partnerName: caseData.partner?.tradeName || caseData.partner?.name || 'Não informada',
        analysisDate: new Date(caseData.createdAt).toLocaleDateString('pt-BR'),
        suggestedCIDs: caseData.report.suggestedCIDs || 'Não especificado',
        finalContent: finalText,
        doctorName,
        doctorCrm,
        doctorSpecialty: doctor.specialty,
        signedAt,
        signatureCode,
        verificationUrl,
        certInfo,
        pfxBuffer,
        pfxPassword: certificatePassword,
      });

      // 5. Salva o PDF assinado imutável no Supabase Storage
      const storagePath = `signed-reports/${caseData.id}/${signatureCode}.pdf`;
      const { error: uploadErr } = await supabase.storage
        .from('documents')
        .upload(storagePath, signedPdfBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadErr) {
        console.error('[Sign A1] Erro ao salvar PDF assinado no Supabase Storage:', uploadErr);
        return NextResponse.json(
          { error: 'Erro ao armazenar o PDF assinado no servidor de documentos.' },
          { status: 500 }
        );
      }

      const { data: publicUrlData } = supabase.storage
        .from('documents')
        .getPublicUrl(storagePath);

      const signatureType = certInfo.isIcpBrasil ? 'A1_ICP_BRASIL' : 'A1_SELF_SIGNED';

      await prisma.report.update({
        where: { caseId },
        data: {
          finalContent: finalText,
          signedAt,
          signedByDoctorId: doctor.id,
          signedByDoctorName: doctorName,
          signedByDoctorCrm: doctorCrm,
          signedPdfUrl: publicUrlData.publicUrl,
          signatureType,
          signatureHash,
          signatureCode,
          certificateSubject: certInfo.subjectCn,
          certificateIssuer: certInfo.issuerCn,
          certificateSerial: certInfo.serialNumber,
          certificateThumbprint: certInfo.thumbprintSha256,
          certificateValidTo: certInfo.validTo,
        },
      });

      await prisma.case.update({
        where: { id: caseId },
        data: { status: 'COMPLETED' },
      });

      return NextResponse.json({
        success: true,
        signatureType,
        signatureCode,
        signatureHash,
        signedPdfUrl: publicUrlData.publicUrl,
        message: certInfo.isIcpBrasil
          ? 'Laudo assinado digitalmente com Certificado A1 ICP-Brasil (PAdES)!'
          : 'Laudo assinado digitalmente com Certificado Digital A1 (PAdES)!',
      });
    }

    // ── FLUXO 2: MÉDICO AINDA NÃO CADASTROU CERTIFICADO A1 ──
    if (!allowWithoutA1) {
      return NextResponse.json(
        {
          error:
            'Nenhum Certificado Digital A1 configurado na sua conta. Cadastre seu arquivo .pfx/.p12 em Configurações ou confirme a homologação eletrônica simples.',
          missingCertificate: true,
        },
        { status: 400 }
      );
    }

    await prisma.report.update({
      where: { caseId },
      data: {
        finalContent: finalText,
        signedAt,
        signedByDoctorId: doctor.id,
        signedByDoctorName: doctorName,
        signedByDoctorCrm: doctorCrm,
        signatureType: 'SIMPLE_ELECTRONIC',
        signatureCode,
      },
    });

    await prisma.case.update({
      where: { id: caseId },
      data: { status: 'COMPLETED' },
    });

    return NextResponse.json({
      success: true,
      signatureType: 'SIMPLE_ELECTRONIC',
      signatureCode,
      message: 'Laudo homologado eletronicamente com sucesso.',
    });
  } catch (error: any) {
    console.error('[Sign] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Falha ao assinar e homologar o laudo.' },
      { status: 500 }
    );
  }
}
