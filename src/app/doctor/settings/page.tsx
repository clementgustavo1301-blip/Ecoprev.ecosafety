"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Stethoscope,
  ArrowLeft,
  Save,
  Check,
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
  Eye,
  EyeOff,
  QrCode,
} from "lucide-react";
import { formatCountPt, formatCrm } from "@/lib/format";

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

  // Certificado Digital A1
  const [certificate, setCertificate] = useState<DoctorCertInfo | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certPassword, setCertPassword] = useState("");
  const [showCertPassword, setShowCertPassword] = useState(false);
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
        throw new Error(data.error || "Falha ao salvar alterações.");
      }

      setSuccessMsg(data.message || "Dados atualizados com sucesso.");
      if (data.user) {
        setName(data.user.name);
        setCrm(data.user.crm);
        setSpecialty(data.user.specialty);
      }
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao atualizar dados.");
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
      setShowCertPassword(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setCertSuccessMsg(data.message || "Certificado Digital A1 configurado com sucesso.");
      setTimeout(() => setCertSuccessMsg(""), 6000);
    } catch (err: any) {
      setCertErrorMsg(err.message || "Erro ao cadastrar certificado A1.");
    } finally {
      setUploadingCert(false);
    }
  };

  const handleRemoveCertificate = async () => {
    if (
      !confirm(
        "Remover o Certificado Digital A1 da sua conta? Você poderá cadastrar um novo arquivo .pfx/.p12 a qualquer momento."
      )
    ) {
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
      <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
        <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6" aria-busy="true" aria-label="Carregando configurações">
          <div className="h-5 w-44 max-w-full skeleton" />
          <div className="space-y-2">
            <div className="h-8 w-80 max-w-full skeleton" />
            <div className="h-4 w-96 max-w-full skeleton" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-8 space-y-5 sm:space-y-6">
              <div className="surface-sheet rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="h-4 w-44 max-w-full skeleton" />
                <div className="h-10 w-full skeleton" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="h-10 skeleton" />
                  <div className="h-10 skeleton" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="h-10 skeleton" />
                  <div className="h-10 skeleton" />
                </div>
              </div>
              <div className="surface-sheet rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="h-5 w-60 max-w-full skeleton" />
                <div className="h-24 w-full skeleton rounded-xl" />
                <div className="h-11 w-full skeleton" />
              </div>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="surface-sheet rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="h-4 w-36 max-w-full skeleton" />
                <div className="h-32 w-full skeleton rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cleanCrmDisplay = formatCrm(crm, "CRM/UF 000000");

  return (
    <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
        <div>
          <Link
            href="/doctor/dashboard"
            className="inline-flex items-center gap-2 py-1 min-h-[36px] text-sm font-semibold text-[#425466] hover:text-[#0f4c81] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a fila pericial</span>
          </Link>
        </div>

        <header className="surface-dark-hero rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-40"
          />
          <div className="relative z-10 flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] ring-1 ring-white/25 text-white shadow-[0_6px_16px_-4px_rgba(56,189,248,0.45)] flex items-center justify-center shrink-0">
              <FileKey2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Configurações do perito
              </span>
              <h1 className="text-xl sm:text-[28px] font-extrabold text-white tracking-[-0.02em]">
                Perfil e certificado digital A1
              </h1>
              <p className="text-sm text-[#cfe4fa]">
                Mantenha sua identificação profissional atualizada e gerencie o arquivo .pfx/.p12
                usado na assinatura PAdES dos laudos.
              </p>
            </div>
          </div>
        </header>

        {successMsg && (
          <div className="bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#0b8765] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] px-4 py-3 rounded-xl text-sm flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna principal (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Dados profissionais */}
            <form
              onSubmit={handleSave}
              className="surface-sheet rounded-2xl overflow-hidden"
            >
              <div className="px-4 sm:px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
                <h2 className="text-sm font-bold text-[#0f172a]">
                  Identificação profissional
                </h2>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                <div>
                  <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#1b72b8]" />
                    <span>Nome completo com título</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Dr. Carlos Eduardo Silva"
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Registro CRM (com UF)</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={crm}
                      onChange={(e) => setCrm(e.target.value.toUpperCase())}
                      placeholder="Ex.: CRM/RN 12345"
                      className="input-field uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Especialidade médica</span>
                    </label>
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Medicina do Trabalho"
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Telefone / WhatsApp</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(00) 00000-0000"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="text-[13px] font-semibold text-[#64748b] mb-1.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      <span>E-mail de acesso</span>
                    </label>
                    <input type="email" disabled value={email} className="input-field" />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#e2e8f0] flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary btn-label-stack w-full sm:w-auto text-sm font-semibold px-5 py-2.5 min-h-[44px] rounded-xl disabled:opacity-50"
                  >
                    <span
                      className={`inline-flex items-center gap-2 ${
                        saving ? "invisible" : "visible"
                      }`}
                    >
                      <Save className="w-4 h-4" />
                      <span>Salvar alterações</span>
                    </span>
                    {saving && (
                      <div
                        aria-label="Salvando alterações"
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                      />
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Certificado Digital A1 */}
            <div className="surface-sheet rounded-2xl overflow-hidden">
              <div className="h-1 eco-stripe-bar w-full" />
              <div className="px-4 sm:px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fbff] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#ebf3fc] border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
                    <FileKey2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0f172a]">
                      Certificado digital A1 (e-CPF / ICP-Brasil)
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      Assinatura criptográfica PAdES embutida no PDF (.pfx ou .p12)
                    </p>
                  </div>
                </div>

                {certificate ? (
                  certificate.isExpired ? (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#fef2f2] text-[#b91c1c] border border-[#fecaca]">
                      Expirado
                    </span>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]">
                      {certificate.isIcpBrasil ? "ICP-Brasil ativo" : "A1 ativo"}
                    </span>
                  )
                ) : (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#fffbeb] text-[#92400e] border border-[#fde68a]">
                    Não configurado
                  </span>
                )}
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                {certSuccessMsg && (
                  <div className="bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0b8765] shrink-0" />
                    <span>{certSuccessMsg}</span>
                  </div>
                )}

                {certErrorMsg && (
                  <div
                    role="alert"
                    className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{certErrorMsg}</span>
                  </div>
                )}

                {certificate && (
                  <div className="bg-[#f4f8ff] border border-[#c7ddf7] rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-[#124e82]">
                          Certificado cadastrado
                        </p>
                        <p className="text-sm font-bold text-[#0f172a] break-words">
                          {certificate.subjectCn.replace(/:\d{11,14}$/, "")}
                        </p>
                        {certificate.subjectCpf && (
                          <p className="font-mono text-[#1b72b8] font-medium">
                            CPF {certificate.subjectCpf}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleRemoveCertificate}
                        disabled={removingCert}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg bg-white hover:bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-xs font-semibold active:scale-[0.97] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] shrink-0 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{removingCert ? "Removendo..." : "Remover"}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#d5e4ff]">
                      <div>
                        <span className="text-[#64748b] block text-[11px]">
                          Autoridade certificadora
                        </span>
                        <span className="text-[#0f172a] font-semibold">
                          {certificate.issuerCn}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748b] block text-[11px]">Validade</span>
                        <span
                          className={`font-semibold inline-flex items-center gap-1 ${
                            certificate.isExpired
                              ? "text-[#dc2626]"
                              : certificate.daysRemaining <= 30
                              ? "text-[#b45309]"
                              : "text-[#065f46]"
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Até {new Date(certificate.validTo).toLocaleDateString("pt-BR")} (
                          {certificate.isExpired
                            ? "Expirado"
                            : formatCountPt(certificate.daysRemaining, "dia", "dias")}
                          )
                        </span>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-[#64748b] block text-[11px]">
                          Número de série e arquivo
                        </span>
                        <span className="font-mono text-[11px] text-[#334155] break-all">
                          {certificate.serialNumber} • {certificate.fileName}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleUploadCertificate} className="space-y-4">
                  <div>
                    <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>
                        {certificate
                          ? "Substituir arquivo (.pfx ou .p12)"
                          : "Arquivo do certificado (.pfx ou .p12)"}
                      </span>
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pfx,.p12"
                      onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                      className="w-full bg-[#f8fafc] border border-dashed border-[#94a3b8] hover:border-[#1b72b8] rounded-xl px-3.5 py-2.5 text-xs text-[#1e293b] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ebf3fc] file:text-[#124e82] hover:file:bg-[#dceafb] cursor-pointer transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="upload-cert-password"
                      className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Senha do certificado (apenas para validação)</span>
                    </label>
                    <div className="relative">
                      <input
                        id="upload-cert-password"
                        type={showCertPassword ? "text" : "password"}
                        value={certPassword}
                        onChange={(e) => setCertPassword(e.target.value)}
                        placeholder="Digite a senha do arquivo .pfx / .p12"
                        autoComplete="off"
                        className="input-field pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCertPassword((v) => !v)}
                        aria-label={showCertPassword ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-[#64748b] hover:text-[#0f172a] flex items-center justify-center"
                      >
                        {showCertPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-[#64748b] mt-2 leading-relaxed">
                      O arquivo <code className="font-mono text-[#124e82]">.pfx</code> é
                      criptografado com <strong className="text-[#1e293b]">AES-256-GCM</strong>{" "}
                      antes de ser salvo no banco. Sua senha{" "}
                      <strong className="text-[#1e293b]">nunca é armazenada</strong> e será
                      solicitada somente no ato de assinar cada laudo.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={uploadingCert || !certFile || !certPassword}
                      className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-2.5 min-h-[44px] rounded-xl disabled:opacity-45"
                    >
                      {uploadingCert ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Validando certificado...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {certificate
                              ? "Atualizar certificado A1"
                              : "Validar e salvar certificado A1"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Coluna lateral — Prévia fiel do carimbo no PDF (4 cols) */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-8">
            <div className="surface-sheet rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#1b72b8]" />
                <h3 className="text-sm font-bold text-[#0f172a]">
                  Prévia do selo no PDF
                </h3>
              </div>

              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-4 py-5">
                {/* Carimbo discreto diretamente acima do nome do médico */}
                <div className="mx-auto max-w-[290px] bg-white border border-[#dce7f7] border-l-2 border-l-[#1b72b8] flex items-stretch">
                  <div className="flex-1 min-w-0 px-2.5 py-2 space-y-0.5 text-left">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full inline-flex items-center justify-center shrink-0 ${
                          certificate && !certificate.isExpired
                            ? "bg-[#10a37f]"
                            : "bg-[#94a3b8]"
                        }`}
                      >
                        <Check className="w-1.5 h-1.5 text-white" strokeWidth={3.5} />
                      </span>
                      <span className="text-[7px] font-bold tracking-wide text-[#164e7d] truncate uppercase">
                        {certificate && !certificate.isExpired
                          ? certificate.isIcpBrasil
                            ? "Assinado digitalmente • ICP-Brasil (A1)"
                            : "Assinado digitalmente • Certificado A1"
                          : "Assinatura digital • Pendente"}
                      </span>
                    </div>
                    <p className="text-[8.5px] font-bold text-[#0f172a] truncate leading-tight pt-0.5">
                      {certificate?.subjectCn?.replace(/:\d{11,14}$/, "").trim() ||
                        "Aguardando arquivo .pfx"}
                    </p>
                    <p className="text-[7px] text-[#475569] truncate leading-tight">
                      Emissor: {certificate?.issuerCn || "Cadastre seu certificado A1"}
                    </p>
                    <p className="text-[6.8px] text-[#475569] truncate leading-tight">
                      Cód.: ECO-2026-XXXXXXXX • PAdES • MP 2.200-2/2001
                    </p>
                  </div>
                  <div className="w-12 border-l border-[#e0ebf8] flex items-center justify-center shrink-0 p-1">
                    <QrCode className="w-9 h-9 text-[#0f2942]" strokeWidth={1.6} />
                  </div>
                </div>

                {/* Linha fina + Nome e CRM logo abaixo do carimbo */}
                <div className="mt-2 text-center">
                  <div className="w-44 h-px bg-[#475569] mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-[#0f172a] leading-tight">
                    {name || "Dr. Nome do Médico"}
                  </p>
                  <p className="text-[10.5px] text-[#475569] mt-0.5 leading-tight">
                    {cleanCrmDisplay}
                    {specialty ? ` • ${specialty}` : " • Medicina do Trabalho"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 text-xs text-[#475569] leading-relaxed space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0f172a]">
                <ShieldCheck className="w-4 h-4 text-[#0b8765]" />
                <span>Validade jurídica</span>
              </div>
              <p>
                Com o certificado <strong className="text-[#0f172a]">e-CPF A1 ICP-Brasil</strong>,
                cada laudo homologado recebe assinatura criptográfica PAdES conforme a MP nº
                2.200-2/2001 e Lei nº 14.063/2020, verificável no Adobe Reader e em{" "}
                <a
                  href="https://validar.iti.gov.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1b72b8] font-semibold hover:underline"
                >
                  validar.iti.gov.br
                </a>
                .
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
