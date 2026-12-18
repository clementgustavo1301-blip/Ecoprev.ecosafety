"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Stethoscope,
  Lock,
  Building2,
  Search,
  Check,
  MapPin,
  Phone,
  Mail,
  ArrowLeft,
  UserCheck,
  Eye,
  EyeOff,
  FileKey2,
  Columns2,
  ScanSearch,
  QrCode,
  AlertCircle,
} from "lucide-react";

function LandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeRole, setActiveRole] = useState<"PARTNER" | "DOCTOR">("PARTNER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Verificador rápido público
  const [verifyCode, setVerifyCode] = useState("");

  // Primeiro Acesso / Onboarding
  const [onboardingMode, setOnboardingMode] = useState(false);
  const [onboardingRole, setOnboardingRole] = useState<"PARTNER" | "DOCTOR">("PARTNER");
  const [onboardingLoading, setOnboardingLoading] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [doctorName, setDoctorName] = useState("");
  const [doctorCrm, setDoctorCrm] = useState("");
  const [doctorSpecialty, setDoctorSpecialty] = useState("Medicina do Trabalho");

  const [partnerCnpj, setPartnerCnpj] = useState("");
  const [fetchingCnpj, setFetchingCnpj] = useState(false);
  const [companyInfo, setCompanyInfo] = useState<{
    companyName: string;
    tradeName: string;
    phone: string;
    address: string;
  } | null>(null);

  const formatCnpj = (val: string) => {
    const raw = val.replace(/\D/g, "").slice(0, 14);
    if (raw.length <= 2) return raw;
    if (raw.length <= 5) return `${raw.slice(0, 2)}.${raw.slice(2)}`;
    if (raw.length <= 8) return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5)}`;
    if (raw.length <= 12)
      return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5, 8)}/${raw.slice(8)}`;
    return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5, 8)}/${raw.slice(8, 12)}-${raw.slice(12, 14)}`;
  };

  const handleFetchCnpj = async (inputCnpj: string) => {
    const clean = inputCnpj.replace(/\D/g, "");
    if (clean.length !== 14) {
      setErrorMsg("O CNPJ deve conter 14 dígitos.");
      return;
    }
    setFetchingCnpj(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/cnpj/${clean}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || "Não foi possível localizar os dados deste CNPJ na Receita Federal."
        );
      }
      setCompanyInfo({
        companyName: data.companyName || "",
        tradeName: data.tradeName || data.companyName || "",
        phone: data.phone || "",
        address: data.address || "",
      });
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao consultar CNPJ.");
    } finally {
      setFetchingCnpj(false);
    }
  };

  useEffect(() => {
    const role = searchParams.get("role");
    const forceOnboarding = searchParams.get("onboarding") === "true";

    if (role === "DOCTOR" || role === "PARTNER") {
      setActiveRole(role);
      if (forceOnboarding) {
        setOnboardingRole(role);
        setOnboardingMode(true);
      }
    }

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          const userRole = data.user.role || (role === "DOCTOR" ? "DOCTOR" : "PARTNER");
          const needsPasswordChange = data.user.mustChangePassword === true;
          const isDocIncomplete =
            userRole === "DOCTOR" && (!data.user.crm || data.user.crm === "CRM/SP A Definir");
          const isPartIncomplete = userRole === "PARTNER" && !data.user.cnpj;

          if (needsPasswordChange || isDocIncomplete || isPartIncomplete || forceOnboarding) {
            setOnboardingRole(userRole);
            setOnboardingMode(true);
            if (data.user.name && !data.user.name.includes("@")) {
              setDoctorName(data.user.name);
            }
            if (data.user.crm && data.user.crm !== "CRM/SP A Definir") {
              setDoctorCrm(data.user.crm);
            }
            if (data.user.cnpj) {
              const formatted = formatCnpj(data.user.cnpj);
              setPartnerCnpj(formatted);
              handleFetchCnpj(formatted);
            }
          }
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const onCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCnpj(e.target.value);
    setPartnerCnpj(formatted);
    const clean = formatted.replace(/\D/g, "");
    if (clean.length === 14) {
      handleFetchCnpj(formatted);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("Preencha seu e-mail e senha para entrar.");
      return;
    }
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: activeRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível autenticar.");

      const finalRole = data.user?.role || activeRole;

      if (data.requiresOnboarding) {
        setOnboardingRole(finalRole);
        setOnboardingMode(true);
        setNewPassword("");
        setConfirmPassword("");
        setLoading(false);
        if (data.user?.name && !data.user.name.includes("@")) {
          setDoctorName(data.user.name);
        }
        if (data.user?.crm && data.user.crm !== "CRM/SP A Definir") {
          setDoctorCrm(data.user.crm);
        }
        if (data.user?.cnpj) {
          setPartnerCnpj(formatCnpj(data.user.cnpj));
        }
        return;
      }

      window.location.href =
        finalRole === "DOCTOR" ? "/doctor/dashboard" : "/partner/dashboard";
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao autenticar.");
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardingLoading(true);
    setErrorMsg("");

    try {
      if (!newPassword || newPassword.length < 6) {
        throw new Error("A nova senha deve ter no mínimo 6 caracteres.");
      }
      if (newPassword !== confirmPassword) {
        throw new Error("A confirmação da nova senha não coincide com a senha digitada.");
      }

      if (onboardingRole === "DOCTOR") {
        if (!doctorName.trim()) throw new Error("Informe seu nome completo.");
        if (!doctorCrm.trim()) throw new Error("Informe seu número de CRM.");
      } else {
        const cleanCnpj = partnerCnpj.replace(/\D/g, "");
        if (cleanCnpj.length !== 14 && cleanCnpj.length !== 11) {
          throw new Error("Informe um CNPJ válido de 14 dígitos (ou CPF com 11 dígitos).");
        }
      }

      const payload = {
        newPassword: newPassword.trim(),
        ...(onboardingRole === "DOCTOR"
          ? {
              name: doctorName,
              crm: doctorCrm,
              specialty: doctorSpecialty,
            }
          : {
              cnpj: partnerCnpj,
              companyName: companyInfo?.companyName,
              tradeName: companyInfo?.tradeName,
              phone: companyInfo?.phone,
              address: companyInfo?.address,
            }),
      };

      const res = await fetch("/api/auth/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar informações.");

      window.location.href =
        data.redirectTo ||
        (onboardingRole === "DOCTOR" ? "/doctor/dashboard" : "/partner/dashboard");
    } catch (err: any) {
      setErrorMsg(err.message || "Falha ao completar cadastro.");
      setOnboardingLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMsg("");
    setOnboardingMode(false);
  };

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = verifyCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verificar/${encodeURIComponent(cleaned)}`);
  };

  const workflowSteps = [
    {
      num: "1",
      title: "Envio em protocolo único",
      desc: "A empresa ou escritório cadastra o colaborador, registra o relato ocupacional e anexa todos os laudos em PDF, receitas e exames.",
    },
    {
      num: "2",
      title: "Leitura e triagem documental",
      desc: "O sistema lê os PDFs multipágina e imagens em paralelo, identifica datas, CRM, medicações e CIDs, e monta a minuta pericial cronológica.",
    },
    {
      num: "3",
      title: "Revisão médica lado a lado",
      desc: "O médico perito compara o dossiê original com a minuta editável na mesma tela, ajusta qualquer trecho e decide com autonomia total.",
    },
    {
      num: "4",
      title: "PDF timbrado com assinatura A1",
      desc: "Na homologação, o laudo é gerado no papel timbrado oficial da Ecoclinic com assinatura PAdES ICP-Brasil e QR Code de verificação pública.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f6fa] text-[#0f172a]">
      {/* Faixa arquitetônica superior ECOCLINIC */}
      <div className="h-1.5 eco-stripe-bar w-full" />

      {/* ═══════════ NAVBAR ═══════════ */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#dce4ee]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <a href="#topo" className="flex items-center gap-3 min-w-0">
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              className="h-8 sm:h-9 w-auto object-contain"
            />
            <span className="hidden sm:inline-block h-6 w-px bg-[#dce4ee]" />
            <span className="hidden sm:inline-block text-sm font-bold tracking-tight text-[#124e82]">
              EcoPrev
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#475569]">
            <a href="#como-funciona" className="hover:text-[#1b72b8] transition-colors">
              Como funciona
            </a>
            <a href="#validar" className="hover:text-[#1b72b8] transition-colors">
              Validar laudo
            </a>
            <a href="#acesso" className="hover:text-[#1b72b8] transition-colors">
              Acesso restrito
            </a>
          </nav>

          <a
            href="#validar"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#124e82] bg-[#ebf3fc] hover:bg-[#dceafb] border border-[#c7ddf7] px-3 sm:px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 text-[#1b72b8]" />
            <span className="sm:hidden">Validar</span>
            <span className="hidden sm:inline">Validar documento</span>
          </a>
        </div>
      </header>

      {/* ═══════════ HERO + PORTAL DE ACESSO INTEGRADO ═══════════ */}
      <section
        id="topo"
        className="relative overflow-hidden py-12 sm:py-16 lg:py-20 px-5 sm:px-8"
      >
        {/* Detalhe decorativo discreto com as 3 barras ECOCLINIC no canto superior esquerdo */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 left-0 w-[340px] sm:w-[460px] opacity-35"
        >
          <div className="h-2.5 w-full bg-[#6ca1ff] rounded-br-full" />
          <div className="h-2.5 w-[80%] bg-[#99beff] rounded-r-full" />
          <div className="h-2.5 w-[64%] bg-[#d5e4ff] rounded-r-full" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start lg:items-center">
          {/* Coluna esquerda — Proposta objetiva */}
          <div className="lg:col-span-7 space-y-7 pt-2">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#1b72b8]">
                Ecoclinic Medicina do Trabalho
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0f172a] tracking-[-0.03em] leading-[1.09] max-w-2xl">
                Perícias médicas documentais com rigor técnico e assinatura ICP-Brasil.
              </h1>
              <p className="text-base sm:text-[17px] text-[#475569] leading-relaxed max-w-xl">
                A empresa envia os documentos em um único protocolo, a plataforma organiza
                cada laudo, exame e receita em uma minuta estruturada, e o médico perito
                revisa lado a lado para homologar em PDF com certificado digital A1.
              </p>
            </div>

            {/* Grade de 4 garantias reais do sistema */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl">
              <div className="bg-white border border-[#dce4ee] rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ebf3fc] text-[#1b72b8] flex items-center justify-center shrink-0">
                  <ScanSearch className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Leitura nativa de PDFs
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Extrai datas, médicos, CRM, medicações, exames e CID-10/CID-11 em paralelo.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#dce4ee] rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ebf3fc] text-[#1b72b8] flex items-center justify-center shrink-0">
                  <Columns2 className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Auditoria lado a lado
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Dossiê original à esquerda e minuta editável à direita. O médico decide tudo.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#dce4ee] rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ecfdf5] text-[#0b8765] flex items-center justify-center shrink-0">
                  <FileKey2 className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Certificado A1 (PAdES)
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Assinatura PKCS#7 embutida no PDF, verificável no Adobe Reader e no ITI.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#dce4ee] rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ecfdf5] text-[#0b8765] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Sigilo e isolamento
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Cada empresa acessa exclusivamente seus próprios casos e laudos homologados.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Coluna direita — Card de Login / Primeiro Acesso */}
          <div id="acesso" className="lg:col-span-5 scroll-mt-24">
            <div className="surface-elevated rounded-2xl overflow-hidden">
              <div className="h-1.5 eco-stripe-bar w-full" />

              <div className="p-6 sm:p-7">
                <div className="mb-5">
                  <h2 className="text-xl font-bold text-[#0f172a] tracking-tight">
                    {onboardingMode ? "Concluir primeiro acesso" : "Acesse sua conta"}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    {onboardingMode
                      ? "Defina sua senha pessoal e confirme seus dados para liberar o painel."
                      : "Escolha seu perfil e informe suas credenciais de acesso."}
                  </p>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mb-4 bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] flex items-start gap-2.5 leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {!onboardingMode ? (
                  <>
                    {/* Seletor de perfil único e claro */}
                    <div
                      role="tablist"
                      aria-label="Perfil de acesso"
                      className="grid grid-cols-2 gap-1.5 p-1 bg-[#f1f5f9] border border-[#dce4ee] rounded-xl mb-5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeRole === "PARTNER"}
                        onClick={() => {
                          setActiveRole("PARTNER");
                          setErrorMsg("");
                        }}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-[13px] font-semibold transition-all ${
                          activeRole === "PARTNER"
                            ? "bg-white text-[#124e82] shadow-sm border border-[#dce4ee]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Building2 className="w-4 h-4 text-[#1b72b8]" />
                        <span>Empresa parceira</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeRole === "DOCTOR"}
                        onClick={() => {
                          setActiveRole("DOCTOR");
                          setErrorMsg("");
                        }}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-[13px] font-semibold transition-all ${
                          activeRole === "DOCTOR"
                            ? "bg-white text-[#124e82] shadow-sm border border-[#dce4ee]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Stethoscope className="w-4 h-4 text-[#1b72b8]" />
                        <span>Médico perito</span>
                      </button>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                        <label
                          htmlFor="login-email"
                          className="block text-[13px] font-semibold text-[#1e293b] mb-1.5"
                        >
                          E-mail
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          required
                          className="input-field"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nome@empresa.com.br"
                          autoComplete="username"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-password"
                          className="block text-[13px] font-semibold text-[#1e293b] mb-1.5"
                        >
                          Senha
                        </label>
                        <div className="relative">
                          <input
                            id="login-password"
                            type={showPassword ? "text" : "password"}
                            required
                            className="input-field pr-11"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Digite sua senha"
                            autoComplete="current-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9] flex items-center justify-center transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full text-sm font-semibold py-3 px-4 rounded-xl mt-1 flex justify-center items-center gap-2 disabled:opacity-55"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Entrando...</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>
                              Entrar como{" "}
                              {activeRole === "DOCTOR" ? "médico perito" : "empresa parceira"}
                            </span>
                          </>
                        )}
                      </button>
                    </form>

                    <p className="mt-5 pt-4 border-t border-[#e8eef5] text-xs text-[#64748b] text-center leading-relaxed">
                      Acesso restrito a contas autorizadas pela Ecoclinic. Cada usuário acessa
                      somente o ambiente do seu perfil.
                    </p>
                  </>
                ) : (
                  /* ════════ PRIMEIRO ACESSO / ONBOARDING ════════ */
                  <div className="space-y-4">
                    <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-3.5 flex items-start gap-3">
                      <Lock className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#78350f] leading-relaxed">
                        <p className="font-bold text-[#92400e]">Primeiro acesso obrigatório</p>
                        <p className="mt-0.5">
                          Cadastre uma nova senha pessoal e confirme seus dados{" "}
                          {onboardingRole === "DOCTOR"
                            ? "profissionais (CRM)"
                            : "da empresa (CNPJ)"}{" "}
                          para ativar sua conta.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCompleteProfile} className="space-y-3.5">
                      {onboardingRole === "DOCTOR" ? (
                        <>
                          <div>
                            <label className="block text-[13px] font-semibold text-[#1e293b] mb-1">
                              Nome completo com título
                            </label>
                            <input
                              type="text"
                              required
                              className="input-field"
                              value={doctorName}
                              onChange={(e) => setDoctorName(e.target.value)}
                              placeholder="Ex.: Dr. Carlos Eduardo Silva"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[13px] font-semibold text-[#1e293b] mb-1">
                                CRM com UF
                              </label>
                              <input
                                type="text"
                                required
                                className="input-field uppercase font-mono"
                                value={doctorCrm}
                                onChange={(e) => setDoctorCrm(e.target.value)}
                                placeholder="CRM/RN 12345"
                              />
                            </div>
                            <div>
                              <label className="block text-[13px] font-semibold text-[#1e293b] mb-1">
                                Especialidade
                              </label>
                              <input
                                type="text"
                                className="input-field"
                                value={doctorSpecialty}
                                onChange={(e) => setDoctorSpecialty(e.target.value)}
                                placeholder="Medicina do Trabalho"
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <label className="block text-[13px] font-semibold text-[#1e293b] mb-1">
                              CNPJ da empresa
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                required
                                className="input-field font-mono flex-1"
                                value={partnerCnpj}
                                onChange={onCnpjChange}
                                placeholder="00.000.000/0001-00"
                                maxLength={18}
                              />
                              <button
                                type="button"
                                onClick={() => handleFetchCnpj(partnerCnpj)}
                                disabled={
                                  fetchingCnpj || partnerCnpj.replace(/\D/g, "").length !== 14
                                }
                                className="btn-secondary px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45"
                              >
                                {fetchingCnpj ? (
                                  <div className="w-3.5 h-3.5 border-2 border-[#1b72b8]/30 border-t-[#1b72b8] rounded-full animate-spin" />
                                ) : (
                                  <>
                                    <Search className="w-3.5 h-3.5 text-[#1b72b8]" />
                                    <span>Buscar</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {companyInfo && (
                            <div className="bg-[#ecfdf5] border border-[#a7f3d0] rounded-xl p-3 text-xs space-y-1">
                              <p className="font-bold text-[#065f46] flex items-center gap-1.5">
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{companyInfo.companyName}</span>
                              </p>
                              {companyInfo.address && (
                                <p className="text-[#047857] leading-snug">
                                  {companyInfo.address}
                                </p>
                              )}
                            </div>
                          )}
                        </>
                      )}

                      <div className="pt-3 border-t border-[#e8eef5] space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[13px] font-semibold text-[#1e293b]">
                              Nova senha pessoal
                            </label>
                            <span className="text-[11px] text-[#64748b]">Mín. 6 caracteres</span>
                          </div>
                          <div className="relative">
                            <input
                              type={showNewPassword ? "text" : "password"}
                              required
                              minLength={6}
                              className="input-field pr-11"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Crie sua nova senha"
                              autoComplete="new-password"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword((v) => !v)}
                              aria-label={showNewPassword ? "Ocultar senha" : "Mostrar senha"}
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-[#64748b] hover:text-[#0f172a] flex items-center justify-center"
                            >
                              {showNewPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1e293b] mb-1">
                            Confirmar nova senha
                          </label>
                          <input
                            type={showNewPassword ? "text" : "password"}
                            required
                            minLength={6}
                            className={`input-field ${
                              confirmPassword && confirmPassword !== newPassword
                                ? "!border-[#dc2626]"
                                : ""
                            }`}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repita a nova senha"
                            autoComplete="new-password"
                          />
                          {confirmPassword && confirmPassword !== newPassword && (
                            <p className="text-xs text-[#dc2626] mt-1">
                              As senhas não coincidem.
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={
                          onboardingLoading ||
                          !newPassword ||
                          newPassword.length < 6 ||
                          newPassword !== confirmPassword ||
                          (onboardingRole === "PARTNER" &&
                            partnerCnpj.replace(/\D/g, "").length < 11) ||
                          (onboardingRole === "DOCTOR" &&
                            (!doctorName.trim() || !doctorCrm.trim()))
                        }
                        className="btn-primary w-full text-sm font-semibold py-3 px-4 rounded-xl flex justify-center items-center gap-2 disabled:opacity-50"
                      >
                        {onboardingLoading ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <UserCheck className="w-4 h-4" />
                            <span>Salvar senha e acessar painel</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={resetForm}
                        className="w-full text-center text-xs font-medium text-[#475569] hover:text-[#0f172a] py-1.5 flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Voltar para o login</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ COMO FUNCIONA + AMOSTRA DO LAUDO A4 ═══════════ */}
      <section
        id="como-funciona"
        className="bg-white border-y border-[#dce4ee] py-16 sm:py-20 px-5 sm:px-8 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] tracking-tight">
                Do dossiê enviado ao laudo assinado em quatro etapas
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
                A plataforma elimina a triagem manual repetitiva para que o médico perito
                dedique atenção integral à análise técnica e à decisão clínica.
              </p>
            </div>

            <ol className="space-y-0 divide-y divide-[#eef2f7]">
              {workflowSteps.map((step) => (
                <li key={step.num} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="w-8 h-8 rounded-full bg-[#ebf3fc] border border-[#c7ddf7] text-[#124e82] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                    {step.num}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[15px] font-bold text-[#0f172a]">{step.title}</h3>
                    <p className="text-sm text-[#475569] mt-1 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Miniatura fiel do documento A4 timbrado ECOCLINIC */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[460px] bg-white border border-[#cbd5e1] rounded-xl shadow-[0_20px_50px_rgba(15,23,42,0.1)] overflow-hidden">
              {/* Topo do papel timbrado */}
              <div className="flex items-start justify-between pr-5 pb-3">
                <div className="w-[58%] pt-0">
                  <div className="h-2.5 w-full bg-[#6ca1ff] rounded-br-full" />
                  <div className="h-2.5 w-[82%] bg-[#99beff] rounded-r-full" />
                  <div className="h-2.5 w-[68%] bg-[#d5e4ff] rounded-r-full" />
                </div>
                <img
                  src="/letterhead/ecoclinic-logo.png"
                  alt="Logo Ecoclinic"
                  className="h-8 w-auto object-contain mt-2.5"
                />
              </div>

              <div className="px-6 py-4 space-y-4">
                <div className="text-center pb-3 border-b border-[#d5e4ff]">
                  <p className="text-[12px] font-extrabold tracking-wider text-[#1b72b8] uppercase">
                    Parecer Técnico Médico-Pericial
                  </p>
                  <p className="text-[10px] font-mono text-[#64748b] mt-0.5">
                    PROTOCOLO #20260001
                  </p>
                </div>

                <div className="bg-[#f4f8ff] border border-[#dce7f7] border-l-[3px] border-l-[#1b72b8] rounded-md p-3 space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] font-bold uppercase text-[#64748b]">
                        Paciente avaliado
                      </p>
                      <p className="font-bold text-[#0f172a]">Colaborador(a) exemplo</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase text-[#64748b]">
                        Status pericial
                      </p>
                      <p className="font-bold text-[#0b8765]">Homologado e assinado</p>
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-[#dce7f7]">
                    <p className="text-[9px] font-bold uppercase text-[#64748b]">
                      CIDs comprovados nos anexos
                    </p>
                    <p className="font-semibold text-[#1b72b8]">
                      Extração direta dos laudos e exames anexados
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="h-2.5 w-44 rounded bg-[#d5e4ff]" />
                  <div className="h-2 w-full rounded bg-[#e8eef5]" />
                  <div className="h-2 w-[92%] rounded bg-[#e8eef5]" />
                  <div className="h-2 w-[78%] rounded bg-[#e8eef5]" />
                </div>

                {/* Mini carimbo A1 discreto acima da assinatura do médico */}
                <div className="pt-2">
                  <div className="mx-auto max-w-[290px] bg-white border border-[#dce7f7] border-l-2 border-l-[#1b72b8] flex items-stretch">
                    <div className="flex-1 min-w-0 px-2.5 py-2 space-y-0.5 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10a37f] inline-flex items-center justify-center shrink-0">
                          <Check className="w-1.5 h-1.5 text-white" strokeWidth={3.5} />
                        </span>
                        <span className="text-[7px] font-bold tracking-wide text-[#164e7d] truncate uppercase">
                          Assinado digitalmente • ICP-Brasil (A1)
                        </span>
                      </div>
                      <p className="text-[8.5px] font-bold text-[#0f172a] truncate leading-tight pt-0.5">
                        DR(A). MÉDICO PERITO RESPONSÁVEL
                      </p>
                      <p className="text-[7px] text-[#475569] truncate leading-tight">
                        Carimbo temporal • SHA-256 • PAdES / PKCS#7
                      </p>
                      <p className="text-[6.8px] font-mono text-[#475569] truncate leading-tight">
                        Cód.: ECO-2026-XXXXXXXX • MP 2.200-2/2001
                      </p>
                    </div>
                    <div className="w-12 border-l border-[#e0ebf8] flex items-center justify-center shrink-0 p-1">
                      <QrCode className="w-9 h-9 text-[#0f2942]" strokeWidth={1.6} />
                    </div>
                  </div>
                  <div className="mt-1.5 text-center">
                    <div className="w-44 h-px bg-[#475569] mx-auto mb-1" />
                    <p className="text-[10.5px] font-bold text-[#0f172a] leading-tight">
                      Dr(a). Médico Perito
                    </p>
                    <p className="text-[8.5px] text-[#475569] leading-tight mt-0.5">
                      CRM/RN 00000 • Medicina do Trabalho
                    </p>
                  </div>
                </div>
              </div>

              {/* Rodapé do papel timbrado */}
              <div className="pt-2">
                <div className="flex flex-col items-end">
                  <div className="h-2 w-[36%] bg-[#d5e4ff] rounded-l-full" />
                  <div className="h-2 w-[45%] bg-[#99beff] rounded-l-full" />
                </div>
                <div className="h-2.5 w-full bg-[#6ca1ff]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ VALIDADOR PÚBLICO RÁPIDO ═══════════ */}
      <section id="validar" className="py-14 px-5 sm:px-8 bg-[#f3f6fa] scroll-mt-16">
        <div className="max-w-4xl mx-auto surface-sheet rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-md">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0b8765]">
              <ShieldCheck className="w-4 h-4" />
              <span>Verificação pública de autenticidade</span>
            </div>
            <h2 className="text-xl font-bold text-[#0f172a]">
              Recebeu um laudo da Ecoclinic?
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Informe o código impresso no selo digital do PDF para confirmar titular, CRM,
              autoridade certificadora e hash SHA-256.
            </p>
          </div>

          <form
            onSubmit={handleQuickVerify}
            className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto md:min-w-[340px]"
          >
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
              placeholder="ECO-2026-XXXXXXXX"
              aria-label="Código de verificação do laudo"
              className="input-field font-mono uppercase flex-1"
            />
            <button
              type="submit"
              disabled={!verifyCode.trim()}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold shrink-0 disabled:opacity-50"
            >
              Verificar
            </button>
          </form>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="mt-auto bg-white border-t border-[#dce4ee] py-8 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#475569]">
          <div className="flex items-center gap-3">
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              className="h-7 w-auto object-contain"
            />
            <span className="text-[#64748b]">
              &copy; {new Date().getFullYear()} Ecoclinic Medicina do Trabalho.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#1b72b8]" />
              (84) 98624-1813
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#1b72b8]" />
              ecoclinic.atendimento@gmail.com
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1b72b8]" />
              Av. Francisco Mota, 645, Alto de São Manoel – Mossoró/RN
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f3f6fa]">
          <div className="w-7 h-7 border-2 border-[#1b72b8]/25 border-t-[#1b72b8] rounded-full animate-spin" />
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
