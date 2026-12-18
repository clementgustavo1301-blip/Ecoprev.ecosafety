"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Stethoscope,
  Lock,
  Building2,
  Search,
  Check,
  MapPin,
  Phone,
  Mail,
  ArrowLeft,
  ArrowRight,
  UserCheck,
  Eye,
  EyeOff,
  Clock,
  FileText,
  FolderCheck,
  Scale,
  MessageCircle,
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

  const whatsappUrl =
    "https://wa.me/5584986241813?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20a%20plataforma%20EcoPrev%20da%20Ecoclinic.";

  const audienceProfiles = [
    {
      icon: Scale,
      title: "Escritórios de advocacia",
      subtitle: "Atuação previdenciária e trabalhista",
      desc: "Organize prontuários extensos com rapidez e conte com pareceres médicos técnicos e bem fundamentados para apoiar demandas administrativas e judiciais.",
      points: [
        "Linha do tempo clínica clara e cronológica",
        "Análise objetiva de CID-10/CID-11 e incapacidade",
        "Acompanhamento de cada caso por protocolo",
      ],
    },
    {
      icon: Building2,
      title: "Empresas e RH",
      subtitle: "Gestão de saúde ocupacional",
      desc: "Centralize atestados, receitas e exames de colaboradores em um único canal e receba relatórios padronizados para apoiar decisões de afastamento e retorno.",
      points: [
        "Envio simples de dossiês em PDF ou imagem",
        "Sem documentos perdidos em e-mails",
        "Histórico organizado e acesso rápido aos laudos",
      ],
    },
    {
      icon: Stethoscope,
      title: "Médicos peritos",
      subtitle: "Produtividade com autonomia clínica",
      desc: "Dedique tempo ao raciocínio médico em vez de digitar documentos repetitivos. Revise os anexos lado a lado com a minuta estruturada e finalize com segurança.",
      points: [
        "Triagem automática de datas, CRM e medicações",
        "Edição livre com decisão 100% do especialista",
        "Emissão padronizada no timbrado oficial",
      ],
    },
  ];

  const workflowSteps = [
    {
      num: "1",
      title: "Envio rápido do dossiê",
      desc: "Cadastre o colaborador, registre o relato ocupacional e anexe laudos, receitas e exames em PDF ou imagem em um único protocolo.",
    },
    {
      num: "2",
      title: "Organização e triagem inteligente",
      desc: "A plataforma lê os documentos enviados e estrutura datas, médicos assistentes, medicações e CIDs em uma linha do tempo clínica pronta para análise.",
    },
    {
      num: "3",
      title: "Revisão médica especializada",
      desc: "O médico do trabalho compara os arquivos originais com a minuta estruturada, aprofunda a avaliação técnica e define o parecer com total autonomia.",
    },
    {
      num: "4",
      title: "Entrega do parecer oficial",
      desc: "O laudo é liberado no painel da empresa no papel timbrado da Ecoclinic, pronto para uso corporativo, previdenciário ou jurídico.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f6fa] text-[#0f172a]">
      {/* Faixa arquitetônica superior ECOCLINIC */}
      <div className="h-1.5 eco-stripe-bar w-full" />

      {/* ═══════════ NAVBAR ═══════════ */}
      <header className="sticky top-0 z-30 glass-chrome border-b border-[#0f172a]/[0.08] pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <a href="#topo" className="flex items-center gap-3 min-w-0">
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              width={296}
              height={152}
              className="h-8 sm:h-9 w-auto object-contain"
            />
            <span className="hidden sm:inline-block h-6 w-px bg-[#dce4ee]" />
            <span className="hidden sm:inline-block text-sm font-bold tracking-tight text-[#124e82]">
              EcoPrev
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#475569]">
            <a href="#para-quem" className="hover:text-[#1b72b8] transition-colors">
              Para quem é
            </a>
            <a href="#como-funciona" className="hover:text-[#1b72b8] transition-colors">
              Como funciona
            </a>
            <a href="#contato" className="hover:text-[#1b72b8] transition-colors">
              Contato
            </a>
          </nav>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center gap-2 text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 rounded-lg whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="sm:hidden">Falar conosco</span>
            <span className="hidden sm:inline">Solicitar demonstração</span>
          </a>
        </div>
      </header>

      {/* ═══════════ HERO + PORTAL DE ACESSO INTEGRADO ═══════════ */}
      <section
        id="topo"
        className="relative overflow-hidden py-12 sm:py-16 lg:py-20 px-5 sm:px-8 bg-[radial-gradient(ellipse_70%_55%_at_18%_0%,rgba(108,161,255,0.16),transparent_68%),radial-gradient(ellipse_55%_45%_at_88%_12%,rgba(27,114,184,0.08),transparent_65%)]"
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
          {/* Coluna esquerda — Proposta de valor comercial */}
          <div className="lg:col-span-7 space-y-7 pt-2">
            <div className="space-y-4">
              <span
                className="hero-enter inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#124e82] bg-[#ebf3fc] border border-[#c7ddf7] px-3 py-1 rounded-full"
                style={{ ["--enter-delay" as string]: "0ms" }}
              >
                Ecoclinic Medicina do Trabalho
              </span>
              <h1
                className="hero-enter text-3xl sm:text-5xl font-extrabold text-[#0f172a] tracking-[-0.03em] leading-[1.08] max-w-2xl"
                style={{ ["--enter-delay" as string]: "45ms" }}
              >
                Agilidade e rigor técnico na emissão de pareceres médico-periciais.
              </h1>
              <p
                className="hero-enter text-base sm:text-[17px] text-[#475569] leading-relaxed max-w-[60ch]"
                style={{ ["--enter-delay" as string]: "85ms" }}
              >
                Do envio dos exames à entrega do laudo finalizado. O EcoPrev centraliza
                dossiês clínicos, elimina o retrabalho na triagem e oferece previsibilidade
                para escritórios de advocacia, empresas e equipes de RH.
              </p>
            </div>

            {/* CTAs comerciais principais */}
            <div
              className="hero-enter flex flex-wrap items-center gap-3.5"
              style={{ ["--enter-delay" as string]: "120ms" }}
            >
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 text-sm font-semibold px-5 py-3 rounded-xl"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Falar com a equipe comercial</span>
              </a>
              <a
                href="#como-funciona"
                className="btn-secondary inline-flex items-center gap-2 text-sm font-semibold px-5 py-3 rounded-xl"
              >
                <span>Ver como funciona</span>
                <ArrowRight className="w-4 h-4 text-[#1b72b8]" />
              </a>
            </div>

            {/* Diferenciais de valor */}
            <div
              className="hero-enter grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl pt-1"
              style={{ ["--enter-delay" as string]: "160ms" }}
            >
              <div className="surface-sheet rounded-xl p-4 space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#ebf3fc] text-[#1b72b8] flex items-center justify-center shrink-0">
                  <Clock className="w-[18px] h-[18px]" />
                </div>
                <h2 className="text-sm font-bold text-[#0f172a]">Menos retrabalho</h2>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Exames, laudos e receitas organizados em ordem cronológica sem triagem manual.
                </p>
              </div>

              <div className="surface-sheet rounded-xl p-4 space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#ebf3fc] text-[#1b72b8] flex items-center justify-center shrink-0">
                  <FileText className="w-[18px] h-[18px]" />
                </div>
                <h2 className="text-sm font-bold text-[#0f172a]">Padrão pericial</h2>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Pareceres completos com CID-10/CID-11, nexo causal e capacidade laborativa.
                </p>
              </div>

              <div className="surface-sheet rounded-xl p-4 space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#ebf3fc] text-[#1b72b8] flex items-center justify-center shrink-0">
                  <FolderCheck className="w-[18px] h-[18px]" />
                </div>
                <h2 className="text-sm font-bold text-[#0f172a]">Gestão centralizada</h2>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Acompanhe cada solicitação do envio à entrega em um único painel organizado.
                </p>
              </div>
            </div>
          </div>

          {/* Coluna direita — Card de Login / Primeiro Acesso */}
          <div
            id="acesso"
            className="hero-enter lg:col-span-5 scroll-mt-24"
            style={{ ["--enter-delay" as string]: "65ms" }}
          >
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
                    {/* Seletor de perfil com indicador deslizante via transform (zero layout shift) */}
                    <div
                      role="tablist"
                      aria-label="Perfil de acesso"
                      className="relative grid grid-cols-2 p-1 bg-[#f1f5f9] border border-[#0f172a]/[0.08] rounded-xl mb-5"
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08),0_0_0_1px_rgba(15,23,42,0.06)] transition-transform duration-200 ease-[var(--ease-out)] ${
                          activeRole === "DOCTOR" ? "translate-x-full" : "translate-x-0"
                        }`}
                      />
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeRole === "PARTNER"}
                        onClick={() => {
                          setActiveRole("PARTNER");
                          setErrorMsg("");
                        }}
                        className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-[13px] font-semibold transition-colors duration-150 ${
                          activeRole === "PARTNER"
                            ? "text-[#124e82]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Building2 className="w-4 h-4 text-[#1b72b8] shrink-0" />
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
                        className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-[13px] font-semibold transition-colors duration-150 ${
                          activeRole === "DOCTOR"
                            ? "text-[#124e82]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Stethoscope className="w-4 h-4 text-[#1b72b8] shrink-0" />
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
                          inputMode="email"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="next"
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
                            enterKeyHint="go"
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

                    <p className="mt-5 pt-4 border-t border-[#e8eef5] text-xs text-[#475569] text-center leading-relaxed">
                      Ainda não é parceiro?{" "}
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#1b72b8] hover:text-[#124e82] hover:underline"
                      >
                        Solicite seu credenciamento
                      </a>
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
                                inputMode="numeric"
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
                                className="btn-secondary btn-label-stack px-3.5 rounded-xl text-xs font-semibold shrink-0 disabled:opacity-45"
                              >
                                <span
                                  className={`inline-flex items-center gap-1.5 ${
                                    fetchingCnpj ? "invisible" : "visible"
                                  }`}
                                >
                                  <Search className="w-3.5 h-3.5 text-[#1b72b8]" />
                                  <span>Buscar</span>
                                </span>
                                {fetchingCnpj && (
                                  <div
                                    aria-label="Buscando CNPJ"
                                    className="w-3.5 h-3.5 border-2 border-[#1b72b8]/30 border-t-[#1b72b8] rounded-full animate-spin"
                                  />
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

      {/* ═══════════ PARA QUEM É ═══════════ */}
      <section
        id="para-quem"
        className="bg-white border-t border-[#dce4ee] py-16 sm:py-20 px-5 sm:px-8 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#1b72b8]">
              Solução completa
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] tracking-tight">
              Feito para quem precisa de precisão e agilidade em cada avaliação
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Um fluxo pensado para conectar solicitantes e especialistas com clareza,
              padronização documental e atendimento próximo da equipe Ecoclinic.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {audienceProfiles.map((profile) => (
              <div
                key={profile.title}
                className="surface-sheet rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#124e82] text-white shadow-[0_4px_12px_rgba(27,114,184,0.2)] flex items-center justify-center">
                    <profile.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0f172a]">{profile.title}</h3>
                    <p className="text-xs font-semibold text-[#1b72b8] mt-0.5">
                      {profile.subtitle}
                    </p>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">{profile.desc}</p>
                </div>

                <ul className="space-y-2 pt-4 border-t border-[#0f172a]/[0.07] text-xs sm:text-[13px] text-[#334155]">
                  {profile.points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0b8765] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ COMO FUNCIONA + AMOSTRA DO PARECER ═══════════ */}
      <section
        id="como-funciona"
        className="bg-[#f3f6fa] border-t border-[#dce4ee] py-16 sm:py-20 px-5 sm:px-8 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#1b72b8] mb-2">
                Como funciona
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] tracking-tight">
                Do envio dos documentos ao parecer entregue em quatro etapas
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
                Eliminamos a triagem manual repetitiva para que o médico perito dedique
                atenção integral à análise técnica e sua equipe receba respostas mais rápidas.
              </p>
            </div>

            <ol className="space-y-0 divide-y divide-[#dce4ee]">
              {workflowSteps.map((step) => (
                <li key={step.num} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#c7ddf7] text-[#124e82] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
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

          {/* Miniatura do parecer técnico estruturado ECOCLINIC */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[460px] surface-elevated rounded-xl overflow-hidden">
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
                  width={296}
                  height={152}
                  className="h-8 w-auto object-contain mt-2.5"
                />
              </div>

              <div className="px-6 py-4 space-y-4">
                <div className="text-center pb-3 border-b border-[#d5e4ff]">
                  <p className="text-[12px] font-extrabold tracking-wider text-[#1b72b8] uppercase">
                    Parecer Técnico Médico-Pericial
                  </p>
                  <p className="text-[10px] text-[#64748b] mt-0.5">
                    Modelo padrão oficial · Ecoclinic Medicina do Trabalho
                  </p>
                </div>

                <div className="bg-[#f4f8ff] border border-[#dce7f7] border-l-[3px] border-l-[#1b72b8] rounded-md p-3 space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] font-bold uppercase text-[#64748b]">
                        Avaliado(a)
                      </p>
                      <p className="font-bold text-[#0f172a]">Colaborador(a) exemplo</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase text-[#64748b]">
                        Situação
                      </p>
                      <p className="font-bold text-[#0b8765]">Parecer concluído</p>
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-[#dce7f7]">
                    <p className="text-[9px] font-bold uppercase text-[#64748b]">
                      CIDs comprovados nos anexos
                    </p>
                    <p className="font-semibold text-[#1b72b8]">
                      Levantamento fiel aos laudos e exames enviados
                    </p>
                  </div>
                </div>

                {/* Estrutura das 4 seções do parecer */}
                <div className="space-y-2.5 text-[10.5px]">
                  {[
                    {
                      num: "1.",
                      title: "Histórico Profissional e Queixa Principal",
                      detail: "Contextualização da função e relato ocupacional",
                    },
                    {
                      num: "2.",
                      title: "Análise Documental e de Imagens",
                      detail: "Cronologia de laudos, exames e prescrições anexadas",
                    },
                    {
                      num: "3.",
                      title: "Discussão Técnica e Nexo Causal",
                      detail: "Fundamentação clínica, concausalidade e capacidade",
                    },
                    {
                      num: "4.",
                      title: "Conclusão Pericial",
                      detail: "Diagnósticos comprovados e recomendações objetivas",
                    },
                  ].map((sec) => (
                    <div
                      key={sec.num}
                      className="flex items-start gap-2.5 bg-[#f8fafc] border border-[#e6edf6] rounded-lg px-3 py-2"
                    >
                      <span className="font-extrabold text-[#1b72b8]">{sec.num}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0f172a] leading-tight">{sec.title}</p>
                        <p className="text-[9.5px] text-[#64748b] mt-0.5 leading-snug">
                          {sec.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 text-center">
                  <div className="w-44 h-px bg-[#64748b] mx-auto mb-1.5" />
                  <p className="text-[10.5px] font-bold text-[#0f172a] leading-tight">
                    Dr(a). Médico do Trabalho
                  </p>
                  <p className="text-[8.5px] text-[#475569] leading-tight mt-0.5">
                    CRM · Ecoclinic Medicina do Trabalho
                  </p>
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

      {/* ═══════════ CTA COMERCIAL / CONTATO ═══════════ */}
      <section
        id="contato"
        className="py-16 sm:py-20 px-5 sm:px-8 bg-white border-t border-[#dce4ee] scroll-mt-16"
      >
        <div className="max-w-5xl mx-auto rounded-2xl bg-gradient-to-br from-[#124e82] via-[#165c97] to-[#1b72b8] text-white p-8 sm:p-12 shadow-[0_20px_50px_rgba(18,78,130,0.22)] relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-72 opacity-20"
          >
            <div className="h-3 w-[65%] ml-auto bg-[#d5e4ff] rounded-l-full" />
            <div className="h-3 w-[82%] ml-auto bg-[#99beff] rounded-l-full" />
            <div className="h-3 w-full bg-[#6ca1ff] rounded-tl-full" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#cde2ff]">
                Atendimento comercial · Mossoró/RN
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Quer contratar o EcoPrev para sua empresa ou escritório?
              </h2>
              <p className="text-sm sm:text-base text-[#e2eeff] leading-relaxed">
                Converse com a equipe da Ecoclinic para conhecer o funcionamento na prática,
                entender planos e liberar o acesso da sua equipe.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white text-[#124e82] hover:bg-[#f0f7ff] active:scale-[0.97] font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-[transform,background-color] duration-150 ease-[var(--ease-out)] whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chamar no WhatsApp</span>
              </a>
              <a
                href="mailto:ecoclinic.atendimento@gmail.com?subject=Interesse%20no%20EcoPrev"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 active:scale-[0.97] border border-white/30 text-white font-semibold text-sm px-6 py-3 rounded-xl transition-[transform,background-color] duration-150 ease-[var(--ease-out)] whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                <span>Enviar e-mail</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="mt-auto bg-[#f8fafc] border-t border-[#dce4ee] py-8 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-5 text-xs text-[#475569]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                width={296}
                height={152}
                className="h-7 w-auto object-contain"
              />
              <span className="h-5 w-px bg-[#dce4ee]" />
              <span className="text-[#475569] font-medium">
                EcoPrev — Perícia Médica Documental
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#1b72b8] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#1b72b8]" />
                (84) 98624-1813
              </a>
              <a
                href="mailto:ecoclinic.atendimento@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#1b72b8] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#1b72b8]" />
                ecoclinic.atendimento@gmail.com
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1b72b8]" />
                Av. Francisco Mota, 645, Alto de São Manoel – Mossoró/RN
              </span>
            </div>
          </div>

          <div
            id="validar"
            className="pt-4 border-t border-[#e2eaf4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 scroll-mt-20"
          >
            <span className="text-[#64748b]">
              &copy; {new Date().getFullYear()} Ecoclinic Medicina do Trabalho. Todos os direitos
              reservados.
            </span>

            <form
              onSubmit={handleQuickVerify}
              className="flex items-center gap-2 text-[11px]"
            >
              <label htmlFor="footer-verify-code" className="text-[#64748b] whitespace-nowrap">
                Consultar código de laudo:
              </label>
              <input
                id="footer-verify-code"
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
                placeholder="ECO-2026-XXXXXXXX"
                className="bg-white border border-[#cbd5e1] rounded-md px-2.5 py-1 font-mono uppercase text-[11px] text-[#0f172a] w-40 focus:outline-none focus:border-[#1b72b8]"
              />
              <button
                type="submit"
                disabled={!verifyCode.trim()}
                className="px-2.5 py-1 rounded-md border border-[#cbd5e1] bg-white hover:bg-[#ebf3fc] hover:border-[#c7ddf7] hover:text-[#124e82] active:scale-[0.96] font-semibold text-[#334155] transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] disabled:opacity-45"
              >
                OK
              </button>
            </form>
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
