import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { generateMedicalReport, extractTextFromMultipleImages, ImagePayload } from '@/lib/ai';
import { getCurrentUser } from '@/lib/auth';
import { readFile } from 'fs/promises';
import { join } from 'path';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function detectMimeType(url: string, headerContentType?: string | null): string {
  const cleanHeader = headerContentType?.split(';')[0]?.trim().toLowerCase();
  if (
    cleanHeader &&
    (cleanHeader === 'application/pdf' || cleanHeader.startsWith('image/'))
  ) {
    return cleanHeader;
  }

  const cleanPath = url.split('?')[0].toLowerCase();
  if (cleanPath.endsWith('.pdf')) return 'application/pdf';
  if (cleanPath.endsWith('.png')) return 'image/png';
  if (cleanPath.endsWith('.webp')) return 'image/webp';
  if (cleanPath.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Não autorizado. Faça login para continuar." }, { status: 401 });
    }

    const { caseId } = await req.json();

    if (!caseId) {
      return NextResponse.json({ error: "caseId é obrigatório" }, { status: 400 });
    }

    // Buscar o caso e documentos relacionados
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      include: { 
        documents: true,
        partner: { select: { id: true, name: true } }
      }
    });

    if (!caseData) {
      return NextResponse.json({ error: "Caso não encontrado" }, { status: 404 });
    }

    // ISOLAMENTO MULTI-TENANT: Uma empresa parceira NUNCA pode acionar ou ver casos de outra empresa
    if (user.role === 'PARTNER' && caseData.partnerId !== user.id) {
      return NextResponse.json({ 
        error: "Acesso negado: você não tem permissão para acessar atendimentos de outra empresa." 
      }, { status: 403 });
    }

    // Atualizar status para PROCESSING_AI
    await prisma.case.update({
      where: { id: caseId },
      data: { status: 'PROCESSING_AI' }
    });

    // Baixar documentos em paralelo e processar com visão/leitura nativa de PDF da IA
    let extractedDocumentsText = 'Nenhum documento textual disponível.';
    const imagesPayload: ImagePayload[] = [];
    
    if (caseData.documents.length > 0) {
      const downloaded = await Promise.all(
        caseData.documents.map(async (doc) => {
          if (!doc.url) return null;

          try {
            let base64 = '';
            let headerContentType: string | null = null;

            if (doc.url.startsWith('http')) {
              const response = await fetch(doc.url, { signal: AbortSignal.timeout(15000) });
              if (!response.ok) {
                throw new Error(`Failed to fetch ${doc.url}: ${response.status} ${response.statusText}`);
              }
              headerContentType = response.headers.get('content-type');
              const arrayBuffer = await response.arrayBuffer();
              base64 = Buffer.from(arrayBuffer).toString('base64');
            } else {
              const filePath = join(process.cwd(), 'public', doc.url);
              const fileBuffer = await readFile(filePath);
              base64 = fileBuffer.toString('base64');
            }

            const mimeType = detectMimeType(doc.url, headerContentType);
            const rawFileName = doc.url.split('?')[0].split('/').pop() || 'documento';

            return {
              base64,
              mimeType,
              fileName: decodeURIComponent(rawFileName),
            } as ImagePayload;
          } catch (fileErr) {
            console.error(`Falha ao ler arquivo ${doc.url}:`, fileErr);
            return null;
          }
        })
      );

      for (const item of downloaded) {
        if (item) imagesPayload.push(item);
      }

      if (imagesPayload.length > 0) {
        extractedDocumentsText = await extractTextFromMultipleImages(
          imagesPayload.map(img => ({
            base64: img.base64,
            mimeType: img.mimeType,
            fileName: img.fileName || 'documento'
          }))
        );
      }
    }

    // Chamar o pipeline de IA com Gemini primário (visão multimodal direta de PDFs e imagens + anamnese)
    const result = await generateMedicalReport(
      caseData.patientName,
      caseData.partner?.name || 'Não informada',
      caseData.createdAt.toLocaleDateString('pt-BR'),
      extractedDocumentsText,
      caseData.anamnesis || '',
      imagesPayload
    );

    // Criar ou atualizar o relatório no banco (upsert)
    const savedReport = await prisma.report.upsert({
      where: { caseId },
      create: {
        caseId,
        suggestedCIDs: result.suggestedCIDs,
        causalNexus: result.causalNexus,
        finalContent: result.draftContent,
      },
      update: {
        suggestedCIDs: result.suggestedCIDs,
        causalNexus: result.causalNexus,
        finalContent: result.draftContent,
      }
    });

    // Atualizar status para PENDING_REVIEW
    await prisma.case.update({
      where: { id: caseId },
      data: { status: 'PENDING_REVIEW' }
    });

    return NextResponse.json({ 
      success: true,
      message: 'Minuta pericial gerada com sucesso via Gemini Multimodal',
      report: {
        id: savedReport.id,
        suggestedCIDs: savedReport.suggestedCIDs,
        causalNexus: savedReport.causalNexus,
        finalContent: savedReport.finalContent,
      }
    });
  } catch (error: any) {
    console.error("Erro no processamento IA:", error);
    return NextResponse.json({ 
      error: "Falha no processamento da IA", 
      details: error?.message || 'Erro desconhecido'
    }, { status: 500 });
  }
}
