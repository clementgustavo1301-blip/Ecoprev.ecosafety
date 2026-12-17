"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Stethoscope,
  ArrowLeft,
  Save,
  CheckCircle2,
  ShieldCheck,
  User,
  Award,
  Phone,
  Mail,
  FileCheck2,
  FileKey2,
  Upload,
  Lock,
  Trash2,
  AlertTriangle,
  Calendar,
} from "lucide-react";

interface DoctorCertInfo {
  id: string;
  fileName: string;
  subjectCn: string;
  subjectCpf: string | null;
  issuerCn: string;
  serialNumber: string;
  thumbprintSha256: string;
  validFrom: string;
  validTo: string;
  isIcpBrasil: boolean;
  isActive: boolean;
  isExpired: boolean;
  daysRemaining: number;
  updatedAt: string;
}

export default function DoctorSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [name, setName] = useState("");
  const [crm, setCrm] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Certificado Digital A1 state
  const [certificate, setCertificate] = useState<DoctorCertInfo | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certPassword, setCertPassword] = useState("");
  const [uploadingCert, setUploadingCert] = useState(false);
  const [removingCert, setRemovingCert] = useState(false);
  const [certSuccessMsg, setCertSuccessMsg] = useState("");
  const [certErrorMsg, setCertErrorMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadProfileAndCert() {
      try {
        const [profileRes, certRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/doctor/certificate"),
        ]);

        const profileData = await profileRes.json();
        if (profileData.user) {
          setName(profileData.user.name || "");
          setCrm(profileData.user.crm || "");
          setSpecialty(profileData.user.specialty || "Medicina do Trabalho");
          setPhone(profileData.user.phone || "");
          setEmail(profileData.user.email || "");
        }

        if (certRes.ok) {
          const certData = await certRes.json();
          setCertificate(certData.certificate || null);
        }
      } catch (err) {
        console.error("Erro ao carregar perfil/certificado:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProfileAndCert();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, crm, specialty, phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Falha ao salvar alterações");
      }

      setSuccessMsg(data.message || "Dados atualizados com sucesso!");
      if (data.user) {
        setName(data.user.name);
        setCrm(data.user.crm);
        setSpecialty(data.user.specialty);
      }
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao atualizar dados");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertErrorMsg("");
    setCertSuccessMsg("");

    if (!certFile) {
      setCertErrorMsg("Selecione o arquivo .pfx ou .p12 do seu Certificado Digital A1.");
      return;
    }
    if (!certPassword) {
      setCertErrorMsg("Informe a senha do Certificado Digital A1 para validação.");
      return;
    }

    setUploadingCert(true);
    try {
      const formData = new FormData();
      formData.append("file", certFile);
      formData.append("password", certPassword);

      const res = await fetch("/api/doctor/certificate", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Falha ao validar certificado A1.");
      }

      setCertificate(data.certificate);
      setCertFile(null);
      setCertPassword("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setCertSuccessMsg(data.message || "Certificado Digital A1 configurado com sucesso!");
      setTimeout(() => setCertSuccessMsg(""), 6000);
    } catch (err: any) {
      setCertErrorMsg(err.message || "Erro ao cadastrar certificado A1.");
    } finally {
      setUploadingCert(false);
    }
  };

  const handleRemoveCertificate = async () => {
    if (!confirm("Deseja remover o Certificado Digital A1 da sua conta? Você poderá cadastrar um novo arquivo .pfx/.p12 a qualquer momento.")) {
      return;
    }
    setRemovingCert(true);
    setCertErrorMsg("");
    setCertSuccessMsg("");
    try {
      const res = await fetch("/api/doctor/certificate", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao remover certificado.");
      setCertificate(null);
      setCertSuccessMsg(data.message || "Certificado removido.");
      setTimeout(() => setCertSuccessMsg(""), 4000);
    } catch (err: any) {
      setCertErrorMsg(err.message || "Erro ao remover certificado.");
    } finally {
      setRemovingCert(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="w-7 h-7 border-2 border-[#10a37f]/30 border-t-[#10a37f] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-5 md:p-8 min-h-screen w-full bg-[#0a0a0a]">
      <div className="max-w-[920px] mx-auto">
        {/* Navigation Back */}
        <div className="mb-6">
          <Link
            href="/doctor/dashboard"
            className="inline-flex items-center gap-2 text-sm text-[#737373] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para o painel pericial
          </Link>
        </div>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <Stethoscope className="w-6 h-6 text-[#10a37f]" />
              Configurações do Médico Perito
            </h1>
            <p className="text-sm text-[#737373] mt-1">
              Gerencie sua identificação profissional e seu Certificado Digital A1 (ICP-Brasil) para assinatura PAdES de laudos.
            </p>
          </div>
        </div>

        {/* Feedback Messages */}
        {successMsg && (
          <div className="bg-[#10a37f]/10 border border-[#10a37f]/20 text-[#10a37f] px-4 py-3 rounded-xl mb-6 text-sm flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] px-4 py-3 rounded-xl mb-6 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left 2 Columns: Profile Form + A1 Digital Certificate Card */}
          <div className="md:col-span-2 flex flex-col gap-6">
            {/* Profile Form */}
            <form
              onSubmit={handleSave}
              className="bg-[#141414] border border-[#1e1e1e] rounded-xl p-6 shadow-xl flex flex-col gap-4"
            >
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#a3a3a3] pb-3 border-b border-[#1e1e1e]">
                Identificação Profissional
              </h2>

              <div>
                <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#10a37f]" />
                  Nome Completo com Título
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Dr. Carlos Eduardo Silva"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-[#10a37f]/50 focus:ring-1 focus:ring-[#10a37f]/20 transition-all"
                />
                <span className="text-[11px] text-[#555] mt-1 block">
                  Exibido com destaque no cabeçalho e na assinatura dos laudos periciais.
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#10a37f]" />
                  Registro CRM (com UF)
                </label>
                <input
                  type="text"
                  required
                  value={crm}
                  onChange={(e) => setCrm(e.target.value.toUpperCase())}
                  placeholder="Ex: CRM/RN 123456"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-[#10a37f]/50 focus:ring-1 focus:ring-[#10a37f]/20 transition-all uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-[#10a37f]" />
                  Especialidade Médica
                </label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Ex: Medicina do Trabalho / Perícias Médicas"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-[#10a37f]/50 focus:ring-1 focus:ring-[#10a37f]/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#10a37f]" />
                  Telefone / WhatsApp (Opcional)
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-[#10a37f]/50 focus:ring-1 focus:ring-[#10a37f]/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555] mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#555]" />
                  E-mail de Acesso (Login)
                </label>
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full bg-[#111] border border-[#1e1e1e] rounded-lg px-3.5 py-2.5 text-sm text-[#737373] cursor-not-allowed"
                />
              </div>

              <div className="pt-3 border-t border-[#1e1e1e] flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-lg disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-[#10a37f]/15"
                >
                  {saving ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Salvar Alterações
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* ═══════════════════════════════════════════════════ */}
            {/* CERTIFICADO DIGITAL A1 (ICP-BRASIL .PFX / .P12)    */}
            {/* ═══════════════════════════════════════════════════ */}
            <div className="bg-[#141414] border border-[#1e2d3d] rounded-xl p-6 shadow-xl flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e1e1e]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#6CA1FF]/15 border border-[#6CA1FF]/30 flex items-center justify-center">
                    <FileKey2 className="w-4 h-4 text-[#6CA1FF]" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Certificado Digital A1 (e-CPF / ICP-Brasil)
                    </h2>
                    <p className="text-xs text-[#737373]">
                      Assinatura criptográfica PAdES embutida no PDF (.pfx ou .p12)
                    </p>
                  </div>
                </div>

                {certificate ? (
                  certificate.isExpired ? (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#ef4444]/15 text-[#f87171] border border-[#ef4444]/30">
                      Expirado
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#10a37f]/15 text-[#34d399] border border-[#10a37f]/30">
                      {certificate.isIcpBrasil ? "ICP-Brasil Ativo" : "A1 Ativo"}
                    </span>
                  )
                ) : (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#eab308]/10 text-[#eab308] border border-[#eab308]/25">
                    Não configurado
                  </span>
                )}
              </div>

              {certSuccessMsg && (
                <div className="bg-[#10a37f]/10 border border-[#10a37f]/25 text-[#34d399] px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {certSuccessMsg}
                </div>
              )}

              {certErrorMsg && (
                <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#f87171] px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {certErrorMsg}
                </div>
              )}

              {/* Active Certificate Details */}
              {certificate && (
                <div className="bg-[#0b1117] border border-[#1e2d3d] rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#6CA1FF] font-bold">
                        Certificado Cadastrado
                      </p>
                      <p className="text-sm font-semibold text-white break-words">
                        {certificate.subjectCn}
                      </p>
                      {certificate.subjectCpf && (
                        <p className="text-[#a3a3a3] font-mono">CPF: {certificate.subjectCpf}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveCertificate}
                      disabled={removingCert}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#ef4444]/10 hover:bg-[#ef4444]/20 border border-[#ef4444]/25 text-[#f87171] text-xs font-medium transition-colors shrink-0 disabled:opacity-50"
                      title="Remover certificado A1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {removingCert ? "Removendo..." : "Remover"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#1a2430]">
                    <div>
                      <span className="text-[#666] block text-[10px] uppercase font-semibold">
                        Autoridade Certificadora (Emissor)
                      </span>
                      <span className="text-[#e5e5e5] font-medium">{certificate.issuerCn}</span>
                    </div>
                    <div>
                      <span className="text-[#666] block text-[10px] uppercase font-semibold">
                        Validade
                      </span>
                      <span
                        className={`font-medium flex items-center gap-1 ${
                          certificate.isExpired
                            ? "text-[#f87171]"
                            : certificate.daysRemaining <= 30
                            ? "text-[#eab308]"
                            : "text-[#34d399]"
                        }`}
                      >
                        <Calendar className="w-3 h-3" />
                        Até {new Date(certificate.validTo).toLocaleDateString("pt-BR")} (
                        {certificate.isExpired
                          ? "Expirado"
                          : `${certificate.daysRemaining} dias restantes`}
                        )
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[#666] block text-[10px] uppercase font-semibold">
                        Número de Série / Arquivo
                      </span>
                      <span className="font-mono text-[11px] text-[#a3a3a3] break-all">
                        {certificate.serialNumber} • {certificate.fileName}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Upload / Replace Form */}
              <form onSubmit={handleUploadCertificate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#6CA1FF]" />
                    {certificate
                      ? "Substituir Arquivo do Certificado A1 (.pfx ou .p12)"
                      : "Arquivo do Certificado Digital A1 (.pfx ou .p12)"}
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pfx,.p12"
                    onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                    className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3 py-2 text-xs text-[#e5e5e5] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#6CA1FF]/15 file:text-[#6CA1FF] hover:file:bg-[#6CA1FF]/25 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#a3a3a3] mb-1.5 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#6CA1FF]" />
                    Senha do Certificado A1 (somente para validação)
                  </label>
                  <input
                    type="password"
                    value={certPassword}
                    onChange={(e) => setCertPassword(e.target.value)}
                    placeholder="Digite a senha do arquivo .pfx / .p12"
                    autoComplete="off"
                    className="w-full bg-[#0d0d0d] border border-[#262626] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-[#6CA1FF]/50 focus:ring-1 focus:ring-[#6CA1FF]/20 transition-all"
                  />
                  <span className="text-[11px] text-[#666] mt-1.5 block leading-relaxed">
                    🔒 <strong className="text-[#a3a3a3]">Segurança Zero-Knowledge:</strong> o arquivo{" "}
                    <code className="text-[#6CA1FF]">.pfx</code> é criptografado com{" "}
                    <strong className="text-[#a3a3a3]">AES-256-GCM</strong> antes de ser salvo no banco. Sua senha{" "}
                    <strong className="text-[#a3a3a3]">nunca é armazenada</strong> e será solicitada apenas no momento de assinar cada laudo.
                  </span>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploadingCert || !certFile || !certPassword}
                    className="inline-flex items-center gap-2 bg-[#1B72B8] hover:bg-[#155E99] text-white text-sm font-semibold px-5 py-2.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer shadow-lg shadow-[#1B72B8]/20"
                  >
                    {uploadingCert ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Validando Certificado A1...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        {certificate ? "Atualizar Certificado A1" : "Validar e Salvar Certificado A1"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Side Preview Card */}
          <div className="md:col-span-1 flex flex-col gap-4">
            <div className="bg-[#141414] border border-[#1e1e1e] rounded-xl p-5 shadow-xl">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#a3a3a3] mb-3 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#10a37f]" />
                Prévia da Assinatura
              </h3>
              <p className="text-[12px] text-[#737373] mb-4">
                É assim que sua assinatura oficial aparecerá no rodapé dos laudos homologados:
              </p>

              <div className="bg-[#0d0d0d] border border-dashed border-[#262626] rounded-xl p-4 text-center">
                <div className="w-10 h-10 rounded-full bg-[#10a37f]/10 border border-[#10a37f]/20 flex items-center justify-center mx-auto mb-2 text-[#10a37f]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="font-semibold text-white text-sm">
                  {name || "Dr. Nome do Médico"}
                </div>
                <div className="font-mono text-xs text-[#10a37f] font-medium mt-0.5">
                  {crm || "CRM/UF 000000"}
                </div>
                <div className="text-[11px] text-[#737373] mt-1">
                  {specialty || "Medicina do Trabalho"}
                </div>
                <div className="mt-3 pt-2 border-t border-[#1e1e1e] text-[10px] uppercase tracking-wider font-mono">
                  {certificate && !certificate.isExpired ? (
                    <span className="text-[#34d399]">
                      {certificate.isIcpBrasil
                        ? "✓ Certificado A1 ICP-Brasil (PAdES)"
                        : "✓ Certificado Digital A1 Ativo"}
                    </span>
                  ) : (
                    <span className="text-[#eab308]">Certificado A1 Pendente</span>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-[#141414] border border-[#1e1e1e] rounded-xl p-4 text-xs text-[#737373] leading-relaxed space-y-2">
              <p className="font-medium text-white">🛡️ Validade Jurídica (PAdES / ICP-Brasil)</p>
              <p>
                Ao cadastrar seu certificado digital <strong className="text-[#e5e5e5]">e-CPF A1 (.pfx)</strong>, cada laudo homologado gera um arquivo PDF nativo no papel timbrado ECOCLINIC com assinatura criptográfica <strong className="text-[#e5e5e5]">PKCS#7 / PAdES</strong> embutida, verificável no Adobe Reader e no portal <strong className="text-[#6CA1FF]">validar.iti.gov.br</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
