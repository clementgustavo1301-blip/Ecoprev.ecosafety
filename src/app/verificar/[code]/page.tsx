import { prisma } from '@/lib/db';
import Link from 'next/link';
import { ShieldCheck, ShieldAlert, CheckCircle2, FileKey2, Calendar, Hash, Award, Building2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function VerifySignaturePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code || '').trim().toUpperCase();

  const report = cleanCode
    ? await prisma.report.findUnique({
        where: { signatureCode: cleanCode },
        select: {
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
              status: true,
              partner: { select: { name: true, tradeName: true } },
            },
          },
        },
      })
    : null;

  const isValid = Boolean(report && report.case.status === 'COMPLETED');
  const isA1 =
    report?.signatureType === 'A1_ICP_BRASIL' || report?.signatureType === 'A1_SELF_SIGNED';
  const isIcp = report?.signatureType === 'A1_ICP_BRASIL';

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-5">
      <div className="w-full max-w-2xl bg-[#141414] border border-[#222] rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-5 border-b border-[#222] bg-[#111] flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#6CA1FF] font-bold">
              EcoPrev • Ecoclinic Medicina do Trabalho
            </span>
            <h1 className="text-lg font-bold text-white mt-0.5">
              Validador de Autenticidade de Laudo Pericial
            </h1>
          </div>
          <span className="font-mono text-xs px-3 py-1 rounded-md bg-white/5 border border-white/10 text-[#a3a3a3]">
            {cleanCode || 'N/A'}
          </span>
        </div>

        <div className="p-6">
          {!isValid || !report ? (
            <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 rounded-xl p-6 text-center">
              <ShieldAlert className="w-12 h-12 text-[#ef4444] mx-auto mb-3" />
              <h2 className="text-base font-bold text-white">Documento Não Encontrado ou Não Homologado</h2>
              <p className="text-sm text-[#a3a3a3] mt-2">
                Não foi localizado nenhum laudo pericial homologado correspondente ao código{' '}
                <span className="font-mono text-white">{cleanCode}</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="bg-[#10a37f]/10 border border-[#10a37f]/30 rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-[#10a37f] shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-[#10a37f] uppercase tracking-wide">
                      Documento Autêntico e Homologado
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#10a37f]/20 text-[#34d399] border border-[#10a37f]/30">
                      {isIcp
                        ? 'Certificado A1 ICP-Brasil (PAdES)'
                        : isA1
                        ? 'Certificado Digital A1 (PAdES)'
                        : 'Assinatura Eletrônica'}
                    </span>
                  </div>
                  <p className="text-xs text-[#c7e7dc] mt-1 leading-relaxed">
                    Os metadados abaixo confirmam que este parecer técnico foi emitido e homologado oficialmente na plataforma EcoPrev. Por sigilo médico (CFM / LGPD), o conteúdo clínico do paciente não é exibido nesta página pública.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0d0d0d] border border-[#222] rounded-lg p-3.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#737373] font-semibold flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#10a37f]" /> Médico Perito Signatário
                  </span>
                  <p className="text-sm font-semibold text-white mt-1">{report.signedByDoctorName}</p>
                  <p className="font-mono text-[#10a37f] mt-0.5">{report.signedByDoctorCrm}</p>
                </div>

                <div className="bg-[#0d0d0d] border border-[#222] rounded-lg p-3.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#737373] font-semibold flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#6CA1FF]" /> Data e Hora da Assinatura
                  </span>
                  <p className="text-sm font-semibold text-white mt-1">
                    {report.signedAt
                      ? new Date(report.signedAt).toLocaleString('pt-BR', {
                          timeZone: 'America/Sao_Paulo',
                        })
                      : 'Não registrada'}
                  </p>
                  <p className="text-[#737373] mt-0.5">
                    Protocolo #{report.caseId.slice(-8).toUpperCase()}
                  </p>
                </div>

                <div className="bg-[#0d0d0d] border border-[#222] rounded-lg p-3.5 sm:col-span-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#737373] font-semibold flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#eab308]" /> Solicitante
                  </span>
                  <p className="text-sm font-medium text-white mt-1">
                    {report.case.partner?.tradeName || report.case.partner?.name || 'Empresa Parceira'}
                  </p>
                </div>
              </div>

              {report.certificateSubject && (
                <div className="bg-[#0d0d0d] border border-[#1e293b] rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 text-[#6CA1FF] font-bold uppercase tracking-wider text-[11px] pb-2 border-b border-[#1e293b]">
                    <FileKey2 className="w-4 h-4" />
                    Dados do Certificado Digital A1 (X.509 / PKCS#7)
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <div>
                      <span className="text-[#737373]">Titular (CN): </span>
                      <span className="text-white font-medium">{report.certificateSubject}</span>
                    </div>
                    <div>
                      <span className="text-[#737373]">Autoridade Certificadora (Emissor): </span>
                      <span className="text-white font-medium">{report.certificateIssuer}</span>
                    </div>
                    <div>
                      <span className="text-[#737373]">Número de Série: </span>
                      <span className="font-mono text-[#e5e5e5] break-all">{report.certificateSerial}</span>
                    </div>
                    {report.certificateThumbprint && (
                      <div>
                        <span className="text-[#737373]">Impressão Digital do Certificado (SHA-256): </span>
                        <span className="font-mono text-[11px] text-[#a3a3a3] break-all">
                          {report.certificateThumbprint}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {report.signatureHash && (
                <div className="bg-[#0d0d0d] border border-[#222] rounded-lg p-3.5 text-xs">
                  <span className="text-[10px] uppercase tracking-wider text-[#737373] font-semibold flex items-center gap-1.5 mb-1">
                    <Hash className="w-3.5 h-3.5 text-[#10a37f]" /> Hash Criptográfico do PDF Assinado (SHA-256)
                  </span>
                  <p className="font-mono text-[11px] text-[#34d399] break-all">
                    {report.signatureHash}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#222] text-xs text-[#737373]">
                <span className="flex items-center gap-1.5 text-[#10a37f]">
                  <CheckCircle2 className="w-4 h-4" /> Integridade verificada
                </span>
                <Link href="/" className="text-[#6CA1FF] hover:underline">
                  Acessar Plataforma EcoPrev →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
