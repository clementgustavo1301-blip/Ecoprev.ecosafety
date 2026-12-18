import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  FileKey2,
  Calendar,
  Hash,
  Award,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verificação de Assinatura Digital — Ecoclinic',
  description: 'Consulta pública somente leitura de autenticidade de assinatura digital.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

const VALID_CODE_REGEX = /^ECO-\d{4}-[A-F0-9]{8}$/;

function formatCrm(crm?: string | null) {
  if (!crm) return '';
  const clean = crm.trim();
  return /^crm\b/i.test(clean) ? clean : `CRM ${clean}`;
}

export default async function VerifySignaturePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  let cleanCode = '';
  try {
    cleanCode = decodeURIComponent(code || '').trim().toUpperCase();
  } catch {
    cleanCode = '';
  }
  const isWellFormed = VALID_CODE_REGEX.test(cleanCode);

  // Consulta estritamente mínima: nenhum dado do paciente, empresa solicitante, CID, laudo ou CPF é carregado
  const report = isWellFormed
    ? await prisma.report.findUnique({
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
      })
    : null;

  const isValid = Boolean(report && report.case.status === 'COMPLETED');
  const isIcp = report?.signatureType === 'A1_ICP_BRASIL';
  const isA1 = isIcp || report?.signatureType === 'A1_SELF_SIGNED';
  const cleanSubject = report?.certificateSubject
    ?.replace(/:\d{11,14}$/, '')
    .trim();

  return (
    <div className="flex-1 min-h-screen supports-[min-height:100dvh]:min-h-dvh bg-[#f3f6fa] text-[#0f172a] flex flex-col">
      <div className="bg-white pt-[env(safe-area-inset-top,0px)] shrink-0">
        <div className="h-1.5 eco-stripe-bar w-full" />
      </div>

      <div className="flex-1 flex items-center justify-center px-3 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:px-4 sm:py-14">
        <article className="w-full max-w-xl surface-elevated rounded-2xl overflow-hidden">
          {/* Cabeçalho institucional somente leitura (sem links ou menu) */}
          <div className="bg-white border-b border-[#dce4ee] px-4 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                width={296}
                height={152}
                className="h-7 sm:h-8 w-auto object-contain shrink-0"
              />
              <span className="h-6 w-px bg-[#dce4ee] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#1b72b8] leading-tight">
                  EcoPrev
                </p>
                <h1 className="text-sm font-extrabold text-[#0f172a] leading-tight mt-0.5">
                  Comprovante de autenticidade
                </h1>
              </div>
            </div>

            {isWellFormed && (
              <span className="font-mono text-xs font-semibold px-3 py-1 rounded-lg bg-[#ebf3fc] border border-[#c7ddf7] text-[#124e82] tabular-nums">
                {cleanCode}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            {!isValid || !report ? (
              <div className="bg-[#fef2f2] border border-[#fecaca] rounded-xl p-5 sm:p-7 text-center">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#fecaca] text-[#dc2626] flex items-center justify-center mx-auto mb-3">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-[#991b1b]">
                  Assinatura não localizada
                </h2>
                <p className="text-xs text-[#7f1d1d] mt-1.5 leading-relaxed">
                  Não foi encontrado registro de documento homologado para o código
                  informado.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-[#ecfdf5] border border-[#a7f3d0] rounded-xl p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0b8765] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-extrabold text-[#065f46]">
                        Assinatura digital válida
                      </h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-[#065f46] border border-[#a7f3d0]">
                        {isIcp
                          ? 'ICP-Brasil A1'
                          : isA1
                          ? 'Certificado A1'
                          : 'Eletrônica'}
                      </span>
                    </div>
                    <p className="text-xs text-[#047857] leading-relaxed">
                      Este documento foi homologado e assinado eletronicamente no sistema
                      EcoPrev.
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#f8fafc] border border-[#dce4ee] rounded-xl p-3.5">
                    <dt className="text-[#64748b] font-semibold inline-flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#1b72b8]" />
                      Médico signatário
                    </dt>
                    <dd className="text-[13px] font-bold text-[#0f172a] mt-1 [overflow-wrap:anywhere]">
                      {report.signedByDoctorName}
                    </dd>
                    {report.signedByDoctorCrm && (
                      <dd className="font-mono text-[#1b72b8] font-semibold mt-0.5">
                        {formatCrm(report.signedByDoctorCrm)}
                      </dd>
                    )}
                  </div>

                  <div className="bg-[#f8fafc] border border-[#dce4ee] rounded-xl p-3.5">
                    <dt className="text-[#64748b] font-semibold inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1b72b8]" />
                      Data e hora (Brasília)
                    </dt>
                    <dd className="text-[13px] font-bold text-[#0f172a] mt-1 tabular-nums">
                      {report.signedAt
                        ? new Date(report.signedAt).toLocaleString('pt-BR', {
                            timeZone: 'America/Sao_Paulo',
                          })
                        : '—'}
                    </dd>
                    <dd className="text-[#64748b] mt-0.5">
                      Padrão {isA1 ? 'PAdES / PKCS#7' : 'Eletrônico'}
                    </dd>
                  </div>
                </dl>

                {cleanSubject && (
                  <div className="bg-[#f4f8ff] border border-[#c7ddf7] rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="flex items-center gap-1.5 text-[#124e82] font-bold pb-2 border-b border-[#d5e4ff]">
                      <FileKey2 className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Certificado digital (X.509)</span>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="sm:col-span-2">
                        <dt className="text-[#64748b] text-[11px]">Titular (CN)</dt>
                        <dd className="text-[#0f172a] font-bold text-[13px] [overflow-wrap:anywhere]">
                          {cleanSubject}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748b] text-[11px]">
                          Autoridade certificadora
                        </dt>
                        <dd className="text-[#0f172a] font-semibold">
                          {report.certificateIssuer}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748b] text-[11px]">Número de série</dt>
                        <dd className="font-mono text-[#1e293b] break-all">
                          {report.certificateSerial}
                        </dd>
                      </div>
                      {report.certificateThumbprint && (
                        <div className="sm:col-span-2">
                          <dt className="text-[#64748b] text-[11px]">
                            Impressão digital do certificado (SHA-256)
                          </dt>
                          <dd className="font-mono text-[10.5px] text-[#334155] break-all">
                            {report.certificateThumbprint}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}

                {report.signatureHash && (
                  <div className="bg-[#f8fafc] border border-[#dce4ee] rounded-xl p-3.5 text-xs">
                    <p className="text-[#64748b] font-semibold inline-flex items-center gap-1.5 mb-1">
                      <Hash className="w-3.5 h-3.5 text-[#0b8765]" />
                      Hash SHA-256 do arquivo PDF assinado
                    </p>
                    <p className="font-mono text-[10.5px] text-[#065f46] font-medium break-all">
                      {report.signatureHash}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-[#e2e8f0] space-y-1.5 text-[11px] text-[#64748b] leading-relaxed">
                  <p className="inline-flex items-start gap-1.5 font-semibold text-[#0b8765]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Registro íntegro — página exclusiva de consulta (somente leitura)</span>
                  </p>
                  <p>
                    Por sigilo médico (CFM) e proteção de dados (LGPD), esta página não exibe
                    nome do paciente, CPF, empresa solicitante nem o conteúdo do documento.
                    {isIcp &&
                      ' A assinatura criptográfica embutida no PDF também pode ser conferida em validar.iti.gov.br.'}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="bg-[#f8fafc] border-t border-[#dce4ee] px-4 py-3 sm:px-6 flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1.5 sm:gap-2 text-[10.5px] text-[#475569]">
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#1b72b8] shrink-0" /> (84) 98624-1813
            </span>
            <span className="inline-flex items-center gap-1 [overflow-wrap:anywhere]">
              <Mail className="w-3 h-3 text-[#1b72b8] shrink-0" /> ecoclinic.atendimento@gmail.com
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0f172a]">
              <MapPin className="w-3 h-3 text-[#1b72b8] shrink-0" /> Mossoró/RN
            </span>
          </div>
          <div className="h-1 w-full bg-[#6ca1ff]" />
        </article>
      </div>
    </div>
  );
}
