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
  ArrowUpRight,
  UserCheck,
  Eye,
  EyeOff,
  Zap,
  Award,
  Layers,
  Scale,
  MessageCircle,
  AlertCircle,
  ChevronDown,
  FileStack,
  Sparkles,
  CheckCircle2,
  Headphones,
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

  // Verificador rápido público e estados interativos da landing
  const [verifyCode, setVerifyCode] = useState("");
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
      topBar: "from-[#1e3a8a] via-[#2563eb] to-[#38bdf8]",
      iconBg: "from-[#1e40af] to-[#2563eb]",
      iconShadow: "shadow-[0_8px_20px_-4px_rgba(37,99,235,0.45)]",
      eyebrowColor: "text-[#1d4ed8]",
      tintBg: "bg-gradient-to-b from-[#eff6ff]/80 to-transparent",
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
      topBar: "from-[#0c4a6e] via-[#1b72b8] to-[#38bdf8]",
      iconBg: "from-[#0f4c81] to-[#0284c7]",
      iconShadow: "shadow-[0_8px_20px_-4px_rgba(2,132,199,0.45)]",
      eyebrowColor: "text-[#0369a1]",
      tintBg: "bg-gradient-to-b from-[#f0f9ff]/85 to-transparent",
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
      topBar: "from-[#115e59] via-[#0d9488] to-[#10b981]",
      iconBg: "from-[#0f766e] to-[#059669]",
      iconShadow: "shadow-[0_8px_20px_-4px_rgba(5,150,105,0.42)]",
      eyebrowColor: "text-[#0f766e]",
      tintBg: "bg-gradient-to-b from-[#ecfdf5]/80 to-transparent",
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
      tag: "Recebimento",
      statusText: "Dossiê anexado",
      statusTone: "text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe]",
      highlightSection: 0,
      title: "Envio rápido do dossiê",
      desc: "Cadastre o colaborador, registre o relato ocupacional e anexe laudos, receitas e exames em PDF ou imagem em um único protocolo.",
    },
    {
      num: "2",
      tag: "Triagem",
      statusText: "Cronologia estruturada",
      statusTone: "text-[#0369a1] bg-[#f0f9ff] border-[#bae6fd]",
      highlightSection: 1,
      title: "Organização e triagem inteligente",
      desc: "A plataforma lê os documentos enviados e estrutura datas, médicos assistentes, medicações e CIDs em uma linha do tempo clínica pronta para análise.",
    },
    {
      num: "3",
      tag: "Avaliação",
      statusText: "Em revisão médica",
      statusTone: "text-[#b45309] bg-[#fffbeb] border-[#fde68a]",
      highlightSection: 2,
      title: "Revisão médica especializada",
      desc: "O médico do trabalho compara os arquivos originais com a minuta estruturada, aprofunda a avaliação técnica e define o parecer com total autonomia.",
    },
    {
      num: "4",
      tag: "Entrega",
      statusText: "Parecer concluído",
      statusTone: "text-[#047857] bg-[#ecfdf5] border-[#a7f3d0]",
      highlightSection: 3,
      title: "Entrega do parecer oficial",
      desc: "O laudo é liberado no painel da empresa no papel timbrado da Ecoclinic, pronto para uso corporativo, previdenciário ou jurídico.",
    },
  ];

  const faqItems = [
    {
      q: "Como minha empresa ou escritório começa a usar o EcoPrev?",
      a: "Basta falar com a equipe da Ecoclinic pelo WhatsApp ou e-mail. Após o alinhamento comercial e o credenciamento, você recebe seu acesso, define sua senha pessoal e já pode enviar protocolos no mesmo dia.",
    },
    {
      q: "Quais formatos de documentos podem ser enviados?",
      a: "Você pode anexar vários arquivos em um mesmo atendimento, incluindo PDFs multipágina, laudos, atestados, receitas e imagens (JPG, PNG e WebP) de exames.",
    },
    {
      q: "Quem revisa e emite o parecer técnico final?",
      a: "Todo parecer é analisado, revisado e validado individualmente por um médico do trabalho credenciado da Ecoclinic, que consulta os documentos originais lado a lado antes da liberação.",
    },
    {
      q: "Os casos de cada empresa ficam separados?",
      a: "Sim. Cada empresa parceira acessa exclusivamente os próprios atendimentos, anexos e pareceres concluídos dentro do seu ambiente individual.",
    },
  ];

  const currentStep = workflowSteps[activeStep] || workflowSteps[0];

  return (
    <div className="flex-1 min-h-screen supports-[min-height:100dvh]:min-h-dvh flex flex-col bg-[#eef3f9] text-[#0a192f]">
      {/* ═══════════ NAVBAR ═══════════ */}
      <header className="sticky top-0 z-30 glass-chrome border-b border-[#0a192f]/[0.08] pt-[env(safe-area-inset-top,0px)]">
        {/* Faixa arquitetônica superior ECOCLINIC */}
        <div className="h-1.5 eco-stripe-bar w-full" />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
          <a href="#topo" className="flex items-center gap-3 min-w-0 min-h-[44px]">
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              width={296}
              height={152}
              className="h-7 sm:h-9 w-auto object-contain shrink-0"
            />
            <span className="hidden sm:inline-block h-6 w-px bg-[#0a192f]/12" />
            <div className="hidden sm:block leading-none">
              <span className="block text-[14px] font-extrabold tracking-tight text-[#071a2f]">
                EcoPrev
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#1b72b8] mt-0.5">
                Perícia Digital
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#425466]">
            <a href="#para-quem" className="hover:text-[#0f4c81] transition-colors">
              Para quem é
            </a>
            <a href="#como-funciona" className="hover:text-[#0f4c81] transition-colors">
              Como funciona
            </a>
            <a href="#faq" className="hover:text-[#0f4c81] transition-colors">
              Dúvidas
            </a>
            <a href="#contato" className="hover:text-[#0f4c81] transition-colors">
              Contato
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#acesso"
              className="lg:hidden btn-secondary inline-flex items-center justify-center text-xs font-semibold px-3 py-2 min-h-[40px] rounded-xl whitespace-nowrap shrink-0"
            >
              Entrar
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 min-h-[40px] rounded-xl whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="min-[380px]:hidden">Contato</span>
              <span className="hidden min-[380px]:inline sm:hidden">Falar conosco</span>
              <span className="hidden sm:inline">Solicitar demonstração</span>
            </a>
          </div>
        </div>
      </header>

      {/* ═══════════ HERO + PORTAL DE ACESSO INTEGRADO ═══════════ */}
      <section
        id="topo"
        className="relative overflow-hidden py-8 sm:py-14 lg:py-12 xl:py-16 px-4 sm:px-8 bg-[radial-gradient(ellipse_75%_65%_at_12%_-8%,rgba(27,114,184,0.22),transparent_62%),radial-gradient(ellipse_55%_55%_at_92%_10%,rgba(56,189,248,0.2),transparent_58%),radial-gradient(ellipse_50%_45%_at_52%_100%,rgba(13,148,136,0.1),transparent_62%),linear-gradient(180deg,#f6faff_0%,#eaf2fb_100%)]"
      >
        {/* Malha arquitetônica discreta mascarada radialmente */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 bg-dot-grid-light [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_25%,transparent_80%)]"
        />

        {/* Detalhe decorativo ECOCLINIC no canto superior esquerdo */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 left-0 w-[320px] sm:w-[440px] opacity-60"
        >
          <div className="h-2 w-full bg-[#6ca1ff] rounded-br-full" />
          <div className="h-2 w-[78%] bg-[#99beff] rounded-r-full" />
          <div className="h-2 w-[60%] bg-[#d5e4ff] rounded-r-full" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start lg:items-center">
          {/* Coluna esquerda — Proposta de valor comercial */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7 pt-1">
            <div className="space-y-3.5 sm:space-y-4">
              <span
                className="hero-enter inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-bold tracking-[0.03em] sm:tracking-[0.04em] text-[#0c4a6e] bg-white/90 border border-[#1b72b8]/20 shadow-[0_2px_10px_-2px_rgba(27,114,184,0.18)] px-3 sm:px-3.5 py-1.5 rounded-full max-w-full"
                style={{ ["--enter-delay" as string]: "0ms" }}
              >
                <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-[#0d9488] to-[#38bdf8] shadow-[0_0_8px_rgba(14,165,233,0.7)] shrink-0" />
                <span className="truncate">Ecoclinic Medicina do Trabalho</span>
                <span className="hidden sm:inline text-[#94a3b8]">•</span>
                <span className="hidden sm:inline text-[#1b72b8] whitespace-nowrap">Plataforma EcoPrev</span>
              </span>
              <h1
                className="hero-enter text-[28px] min-[375px]:text-[32px] sm:text-5xl lg:text-[52px] font-extrabold text-[#071a2f] tracking-[-0.032em] leading-[1.08] sm:leading-[1.06] max-w-2xl"
                style={{ ["--enter-delay" as string]: "45ms" }}
              >
                Agilidade e rigor técnico na emissão de{" "}
                <span className="bg-gradient-to-r from-[#0c4a6e] via-[#1b72b8] to-[#0284c7] bg-clip-text text-transparent">
                  pareceres médico-periciais.
                </span>
              </h1>
              <p
                className="hero-enter text-[15px] sm:text-[17px] text-[#425466] leading-relaxed max-w-[58ch]"
                style={{ ["--enter-delay" as string]: "85ms" }}
              >
                Do envio dos exames à entrega do laudo finalizado. O EcoPrev centraliza
                dossiês clínicos, elimina o retrabalho na triagem e oferece previsibilidade
                para escritórios de advocacia, empresas e equipes de RH.
              </p>
            </div>

            {/* CTAs comerciais principais */}
            <div
              className="hero-enter flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5"
              style={{ ["--enter-delay" as string]: "120ms" }}
            >
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-3 min-h-[46px] rounded-xl"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Falar com a equipe comercial</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href="#como-funciona"
                className="group btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-3 min-h-[46px] rounded-xl"
              >
                <span>Ver como funciona</span>
                <ArrowRight className="w-4 h-4 text-[#1b72b8] shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
              </a>
            </div>

            {/* 3 diferenciais interativos com ícones gradientes distintos */}
            <div
              className="hero-enter grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 max-w-2xl pt-0.5 sm:pt-1"
              style={{ ["--enter-delay" as string]: "160ms" }}
            >
              <a
                href="#como-funciona"
                className="group surface-sheet card-hover-lift rounded-2xl p-3.5 sm:p-4 flex sm:block items-start gap-3.5 sm:space-y-2.5 active:scale-[0.99]"
              >
                <div className="flex sm:items-center sm:justify-between shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#0284c7] text-white shadow-[0_6px_16px_-4px_rgba(2,132,199,0.5)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                    <Zap className="w-[18px] h-[18px]" strokeWidth={2.1} />
                  </div>
                  <ArrowUpRight className="hidden sm:block w-4 h-4 text-[#94a3b8] group-hover:text-[#1b72b8] transition-colors" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#071a2f]">Menos retrabalho</h2>
                    <ArrowUpRight className="sm:hidden w-4 h-4 text-[#94a3b8] shrink-0" />
                  </div>
                  <p className="text-xs text-[#425466] leading-relaxed">
                    Exames, laudos e receitas organizados em ordem cronológica sem triagem manual.
                  </p>
                </div>
              </a>

              <a
                href="#como-funciona"
                className="group surface-sheet card-hover-lift rounded-2xl p-3.5 sm:p-4 flex sm:block items-start gap-3.5 sm:space-y-2.5 active:scale-[0.99]"
              >
                <div className="flex sm:items-center sm:justify-between shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0f766e] to-[#059669] text-white shadow-[0_6px_16px_-4px_rgba(5,150,105,0.45)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                    <Award className="w-[18px] h-[18px]" strokeWidth={2.1} />
                  </div>
                  <ArrowUpRight className="hidden sm:block w-4 h-4 text-[#94a3b8] group-hover:text-[#059669] transition-colors" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#071a2f]">Padrão pericial</h2>
                    <ArrowUpRight className="sm:hidden w-4 h-4 text-[#94a3b8] shrink-0" />
                  </div>
                  <p className="text-xs text-[#425466] leading-relaxed">
                    Pareceres completos com CID-10/CID-11, nexo causal e capacidade laborativa.
                  </p>
                </div>
              </a>

              <a
                href="#para-quem"
                className="group surface-sheet card-hover-lift rounded-2xl p-3.5 sm:p-4 flex sm:block items-start gap-3.5 sm:space-y-2.5 active:scale-[0.99]"
              >
                <div className="flex sm:items-center sm:justify-between shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.45)] ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0">
                    <Layers className="w-[18px] h-[18px]" strokeWidth={2.1} />
                  </div>
                  <ArrowUpRight className="hidden sm:block w-4 h-4 text-[#94a3b8] group-hover:text-[#2563eb] transition-colors" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#071a2f]">Gestão centralizada</h2>
                    <ArrowUpRight className="sm:hidden w-4 h-4 text-[#94a3b8] shrink-0" />
                  </div>
                  <p className="text-xs text-[#425466] leading-relaxed">
                    Acompanhe cada solicitação do envio à entrega em um único painel organizado.
                  </p>
                </div>
              </a>
            </div>
          </div>

          {/* Coluna direita — Card de Login com moldura luminosa e topo midnight navy */}
          <div
            id="acesso"
            className="hero-enter lg:col-span-5 scroll-mt-[calc(5.25rem+env(safe-area-inset-top,0px))] lg:scroll-mt-24"
            style={{ ["--enter-delay" as string]: "65ms" }}
          >
            <div className="p-[1px] rounded-[22px] bg-gradient-to-b from-[#6ca1ff]/65 via-[#1b72b8]/25 to-[#071a2f]/15 shadow-[0_24px_60px_-18px_rgba(7,26,47,0.28)]">
              <div className="bg-white rounded-[21px] overflow-hidden">
                <div className="surface-dark-hero border-0 shadow-none px-5 py-4 sm:px-6 sm:py-5 text-white relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-45"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#7dd3fc]">
                        Portal EcoPrev
                      </p>
                      <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mt-0.5 text-white">
                        {onboardingMode ? "Concluir primeiro acesso" : "Acesse sua conta"}
                      </h2>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white/12 border border-white/20 backdrop-blur-xs text-[#bae6fd] flex items-center justify-center shrink-0">
                      {activeRole === "DOCTOR" && !onboardingMode ? (
                        <Stethoscope className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                  <p className="relative z-10 text-xs sm:text-[13px] text-[#cfe4fa] mt-1.5 leading-snug">
                    {onboardingMode
                      ? "Defina sua senha pessoal e confirme seus dados para liberar o painel."
                      : "Escolha seu perfil e informe suas credenciais de acesso."}
                  </p>
                </div>

                <div className="p-4 min-[375px]:p-5 sm:p-7">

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
                        className={`relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-1.5 sm:px-3 min-h-[44px] rounded-lg text-[11px] min-[360px]:text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                          activeRole === "PARTNER"
                            ? "text-[#124e82]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1b72b8] shrink-0" />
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
                        className={`relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-1.5 sm:px-3 min-h-[44px] rounded-lg text-[11px] min-[360px]:text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                          activeRole === "DOCTOR"
                            ? "text-[#124e82]"
                            : "text-[#475569] hover:text-[#0f172a]"
                        }`}
                      >
                        <Stethoscope className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1b72b8] shrink-0" />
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
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                          <input
                            id="login-email"
                            type="email"
                            inputMode="email"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            enterKeyHint="next"
                            required
                            className="input-field pl-10"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nome@empresa.com.br"
                            autoComplete="username"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="login-password"
                          className="block text-[13px] font-semibold text-[#1e293b] mb-1.5"
                        >
                          Senha
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                          <input
                            id="login-password"
                            type={showPassword ? "text" : "password"}
                            enterKeyHint="go"
                            required
                            className="input-field pl-10 pr-12"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Digite sua senha"
                            autoComplete="current-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9] flex items-center justify-center transition-colors"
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
                        className="group btn-primary w-full text-sm font-semibold py-3 px-4 min-h-[46px] rounded-xl mt-1 flex justify-center items-center gap-2 disabled:opacity-55"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Entrando...</span>
                          </>
                        ) : (
                          <>
                            <span>
                              Entrar como{" "}
                              {activeRole === "DOCTOR" ? "médico perito" : "empresa parceira"}
                            </span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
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
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                required
                                className="input-field font-mono flex-1 min-w-0"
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
                                className="btn-secondary btn-label-stack px-3.5 py-2.5 sm:py-0 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-semibold shrink-0 disabled:opacity-45"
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
                              className="input-field pr-12"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Crie sua nova senha"
                              autoComplete="new-password"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword((v) => !v)}
                              aria-label={showNewPassword ? "Ocultar senha" : "Mostrar senha"}
                              className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-[#64748b] hover:text-[#0f172a] flex items-center justify-center"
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
                        className="btn-primary w-full text-sm font-semibold py-3 px-4 min-h-[46px] rounded-xl flex justify-center items-center gap-2 disabled:opacity-50"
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
                        className="w-full text-center text-xs font-medium text-[#475569] hover:text-[#0f172a] py-2 min-h-[40px] flex items-center justify-center gap-1.5 transition-colors"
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
        </div>
      </section>

      {/* ═══════════ FAIXA ARQUITETÔNICA MIDNIGHT NAVY ═══════════ */}
      <section className="bg-[#071a2f] border-y border-white/10 text-white px-4 sm:px-8 py-5 sm:py-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-0 lg:divide-x lg:divide-white/10">
          {[
            {
              icon: FileStack,
              tone: "text-[#38bdf8] bg-[#38bdf8]/12 ring-[#38bdf8]/25",
              title: "Protocolo único",
              sub: "PDFs e imagens no mesmo envio",
            },
            {
              icon: Sparkles,
              tone: "text-[#60a5fa] bg-[#60a5fa]/12 ring-[#60a5fa]/25",
              title: "4 seções técnicas",
              sub: "Estrutura pericial completa",
            },
            {
              icon: CheckCircle2,
              tone: "text-[#34d399] bg-[#34d399]/12 ring-[#34d399]/25",
              title: "Decisão médica",
              sub: "Revisão integral do especialista",
            },
            {
              icon: Headphones,
              tone: "text-[#7dd3fc] bg-[#7dd3fc]/12 ring-[#7dd3fc]/25",
              title: "Suporte direto",
              sub: "Equipe Ecoclinic em Mossoró/RN",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 p-3 sm:p-0 rounded-xl sm:rounded-none bg-white/[0.04] sm:bg-transparent ring-1 ring-white/[0.08] sm:ring-0 lg:px-7 first:lg:pl-0 last:lg:pr-0"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ring-1 flex items-center justify-center shrink-0 ${item.tone}`}
              >
                <item.icon className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] sm:text-sm font-bold text-white leading-tight">{item.title}</p>
                <p className="text-[11.5px] sm:text-xs text-[#9cb7d4] leading-snug mt-0.5">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════ PARA QUEM É ═══════════ */}
      <section
        id="para-quem"
        className="bg-[#f6f9fd] py-12 sm:py-22 px-4 sm:px-8 scroll-mt-[calc(4.75rem+env(safe-area-inset-top,0px))]"
      >
        <div className="max-w-7xl mx-auto space-y-8 sm:space-y-11">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0f4c81] bg-[#e0f2fe] border border-[#bae6fd] px-3 py-1 rounded-full">
              Solução completa
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#071a2f] tracking-[-0.025em]">
              Feito para quem precisa de precisão e agilidade em cada avaliação
            </h2>
            <p className="text-sm sm:text-base text-[#425466] leading-relaxed">
              Um fluxo pensado para conectar solicitantes e especialistas com clareza,
              padronização documental e atendimento próximo da equipe Ecoclinic.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {audienceProfiles.map((profile) => (
              <div
                key={profile.title}
                className="surface-sheet rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${profile.topBar}`} />
                  <div className={`p-5 pb-4 sm:p-6 sm:pb-5 space-y-3.5 ${profile.tintBg}`}>
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${profile.iconBg} ${profile.iconShadow} ring-1 ring-inset ring-white/30 text-white flex items-center justify-center`}
                    >
                      <profile.icon className="w-[22px] h-[22px]" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#071a2f] tracking-tight">
                        {profile.title}
                      </h3>
                      <p className={`text-xs font-bold mt-0.5 ${profile.eyebrowColor}`}>
                        {profile.subtitle}
                      </p>
                    </div>
                    <p className="text-sm text-[#425466] leading-relaxed">{profile.desc}</p>
                  </div>
                </div>

                <ul className="px-5 sm:px-6 py-4 bg-white border-t border-[#0a192f]/[0.07] space-y-2.5 text-xs sm:text-[13px] text-[#334155]">
                  {profile.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#ecfdf5] ring-1 ring-[#059669]/25 text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ COMO FUNCIONA (STEPPER INTERATIVO) + PALCO A4 ═══════════ */}
      <section
        id="como-funciona"
        className="bg-white border-y border-[#0a192f]/[0.08] py-12 sm:py-22 px-4 sm:px-8 scroll-mt-[calc(4.75rem+env(safe-area-inset-top,0px))]"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0f766e] bg-[#ccfbf1]/70 border border-[#99f6e4] px-3 py-1 rounded-full">
                Fluxo interativo
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#071a2f] tracking-[-0.025em]">
                Do envio dos documentos ao parecer entregue em quatro etapas
              </h2>
              <p className="text-sm sm:text-base text-[#425466] leading-relaxed">
                Selecione cada etapa abaixo para visualizar como o caso avança até o parecer
                final no papel timbrado da Ecoclinic.
              </p>
            </div>

            <div className="space-y-2.5" role="tablist" aria-label="Etapas do atendimento">
              {workflowSteps.map((step, idx) => {
                const isActive = idx === activeStep;
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveStep(idx)}
                    className={`w-full text-left rounded-2xl p-3.5 sm:p-4 border flex items-start gap-3 sm:gap-4 active:scale-[0.99] transition-[transform,background-color,border-color,box-shadow] duration-200 ease-[var(--ease-out)] ${
                      isActive
                        ? "bg-gradient-to-r from-[#f0f7ff] to-white border-[#1b72b8]/35 shadow-[0_8px_24px_-12px_rgba(27,114,184,0.3)]"
                        : "bg-white border-[#0a192f]/[0.07] hover:bg-[#f8fafd] hover:border-[#0a192f]/15"
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        isActive
                          ? "bg-gradient-to-br from-[#1b72b8] to-[#0284c7] text-white shadow-[0_4px_12px_-2px_rgba(2,132,199,0.5)]"
                          : "bg-[#eef3f9] text-[#425466]"
                      }`}
                    >
                      {step.num}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <h3
                          className={`text-sm sm:text-[15px] font-bold ${
                            isActive ? "text-[#071a2f]" : "text-[#334155]"
                          }`}
                        >
                          {step.title}
                        </h3>
                        <span
                          className={`text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                            isActive
                              ? "bg-[#1b72b8]/10 text-[#0f4c81]"
                              : "bg-[#f1f5f9] text-[#64748b]"
                          }`}
                        >
                          {step.tag}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#425466] mt-1 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Palco midnight navy destacando a miniatura do parecer ECOCLINIC */}
          <div className="lg:col-span-6">
            <div className="surface-dark-hero rounded-2xl sm:rounded-3xl p-3 sm:p-8 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-50"
              />

              <div className="relative z-10 w-full max-w-[440px] mx-auto bg-white rounded-xl sm:rounded-2xl shadow-[0_24px_60px_rgba(4,14,28,0.55)] ring-1 ring-white/40 overflow-hidden">
                {/* Topo do papel timbrado */}
                <div className="flex items-start justify-between pr-4 sm:pr-5 pb-2.5 sm:pb-3">
                  <div className="w-[58%]">
                    <div className="h-2.5 w-full bg-[#6ca1ff] rounded-br-full" />
                    <div className="h-2.5 w-[82%] bg-[#99beff] rounded-r-full" />
                    <div className="h-2.5 w-[68%] bg-[#d5e4ff] rounded-r-full" />
                  </div>
                  <img
                    src="/letterhead/ecoclinic-logo.png"
                    alt="Logo Ecoclinic"
                    width={296}
                    height={152}
                    className="h-7 sm:h-8 w-auto object-contain mt-2 sm:mt-2.5"
                  />
                </div>

                <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 space-y-3 sm:space-y-3.5">
                  <div className="text-center pb-3 border-b border-[#d5e4ff]">
                    <p className="text-[12px] font-extrabold tracking-wider text-[#1b72b8] uppercase">
                      Parecer Técnico Médico-Pericial
                    </p>
                    <p className="text-[10px] text-[#64748b] mt-0.5">
                      Modelo padrão oficial · Ecoclinic Medicina do Trabalho
                    </p>
                  </div>

                  <div className="bg-[#f4f8ff] border border-[#dce7f7] border-l-[3px] border-l-[#1b72b8] rounded-lg p-3 space-y-1.5 text-[11px]">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[9px] font-bold uppercase text-[#64748b]">
                          Avaliado(a)
                        </p>
                        <p className="font-bold text-[#071a2f]">Colaborador(a) exemplo</p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap transition-colors duration-200 ${currentStep.statusTone}`}
                      >
                        {currentStep.statusText}
                      </span>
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

                  {/* Estrutura das 4 seções com destaque sincronizado à etapa selecionada */}
                  <div className="space-y-2 text-[10.5px]">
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
                    ].map((sec, idx) => {
                      const highlighted = idx === currentStep.highlightSection;
                      const done = idx < currentStep.highlightSection;
                      return (
                        <div
                          key={sec.num}
                          className={`flex items-start gap-2.5 rounded-xl px-3 py-2 border transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-out)] ${
                            highlighted
                              ? "bg-[#eff6ff] border-[#1b72b8]/45 sm:translate-x-1 shadow-2xs"
                              : done
                              ? "bg-[#f8fafc] border-[#a7f3d0]/70"
                              : "bg-[#f8fafc] border-[#e6edf6] opacity-75"
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                              highlighted
                                ? "bg-[#1b72b8] text-white"
                                : done
                                ? "bg-[#059669] text-white"
                                : "bg-[#e2e8f0] text-[#475569]"
                            }`}
                          >
                            {done ? <Check className="w-2.5 h-2.5" strokeWidth={3} /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#071a2f] leading-tight">{sec.title}</p>
                            <p className="text-[9.5px] text-[#64748b] mt-0.5 leading-snug">
                              {sec.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 text-center">
                    <div className="w-44 h-px bg-[#64748b] mx-auto mb-1.5" />
                    <p className="text-[10.5px] font-bold text-[#071a2f] leading-tight">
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
        </div>
      </section>

      {/* ═══════════ DÚVIDAS FREQUENTES (FAQ INTERATIVO) ═══════════ */}
      <section
        id="faq"
        className="bg-[#f6f9fd] py-12 sm:py-20 px-4 sm:px-8 scroll-mt-[calc(4.75rem+env(safe-area-inset-top,0px))]"
      >
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0f4c81] bg-[#e0f2fe] border border-[#bae6fd] px-3 py-1 rounded-full">
              Perguntas frequentes
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071a2f] tracking-[-0.025em]">
              Tire suas dúvidas antes de começar
            </h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`surface-sheet rounded-2xl overflow-hidden transition-colors duration-150 ${
                    isOpen ? "border-[#1b72b8]/30" : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-4 sm:px-6 py-4 min-h-[54px] text-left flex items-center justify-between gap-3 sm:gap-4 hover:bg-[#f8fbff] focus-visible:outline-offset-[-2px] focus-visible:rounded-2xl transition-colors"
                  >
                    <span className="text-sm sm:text-[15px] font-bold text-[#071a2f]">
                      {item.q}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[transform,background-color,color] duration-200 ease-[var(--ease-out)] ${
                        isOpen
                          ? "bg-[#1b72b8] text-white rotate-180"
                          : "bg-[#eef3f9] text-[#425466]"
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  <div className="accordion-grid" data-open={isOpen}>
                    <div>
                      <p className="px-4 sm:px-6 pt-1 pb-4 sm:pb-5 text-sm text-[#425466] leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════ CTA COMERCIAL / CONTATO ═══════════ */}
      <section
        id="contato"
        className="py-12 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#0a192f]/[0.08] scroll-mt-[calc(4.75rem+env(safe-area-inset-top,0px))]"
      >
        <div className="max-w-5xl mx-auto surface-dark-hero rounded-2xl sm:rounded-3xl text-white p-6 sm:p-12 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 bg-dot-grid-dark opacity-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-72 opacity-25"
          >
            <div className="h-3 w-[65%] ml-auto bg-[#d5e4ff] rounded-l-full" />
            <div className="h-3 w-[82%] ml-auto bg-[#99beff] rounded-l-full" />
            <div className="h-3 w-full bg-[#6ca1ff] rounded-tl-full" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Atendimento comercial · Mossoró/RN
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-tight">
                Quer contratar o EcoPrev para sua empresa ou escritório?
              </h2>
              <p className="text-sm sm:text-base text-[#d5e8fb] leading-relaxed">
                Converse com a equipe da Ecoclinic para conhecer o funcionamento na prática,
                entender planos e liberar o acesso da sua equipe.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 w-full sm:w-auto">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group btn-hero-light w-full sm:w-auto inline-flex items-center justify-center gap-2 font-bold text-sm px-6 py-3.5 min-h-[46px] rounded-xl whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#059669]" />
                <span>Chamar no WhatsApp</span>
                <ArrowUpRight className="w-4 h-4 text-[#1b72b8] transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href="mailto:ecoclinic.atendimento@gmail.com?subject=Interesse%20no%20EcoPrev"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/18 active:scale-[0.97] border border-white/25 text-white font-semibold text-sm px-6 py-3.5 min-h-[46px] rounded-xl transition-[transform,background-color] duration-150 ease-[var(--ease-out)] whitespace-nowrap"
              >
                <Mail className="w-4 h-4 text-[#bae6fd]" />
                <span>Enviar e-mail</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ FOOTER MIDNIGHT NAVY ═══════════ */}
      <footer className="mt-auto bg-[#061526] text-[#cbd5e1] border-t border-white/10 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] px-4 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-xs">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-3.5">
              <div className="bg-white rounded-xl px-3 py-1.5 shadow-sm">
                <img
                  src="/letterhead/ecoclinic-logo.png"
                  alt="Ecoclinic Medicina do Trabalho"
                  width={296}
                  height={152}
                  className="h-6 w-auto object-contain"
                />
              </div>
              <span className="h-6 w-px bg-white/15" />
              <div>
                <p className="text-white font-bold text-sm leading-tight">EcoPrev</p>
                <p className="text-[#8ba7c7] text-[11px] mt-0.5">
                  Perícia Médica Documental
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[#cbd5e1]">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#7dd3fc] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#38bdf8]" />
                (84) 98624-1813
              </a>
              <a
                href="mailto:ecoclinic.atendimento@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#7dd3fc] transition-colors [overflow-wrap:anywhere]"
              >
                <Mail className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                <span>ecoclinic.atendimento@gmail.com</span>
              </a>
              <span className="inline-flex items-start gap-1.5 text-[#9cb7d4]">
                <MapPin className="w-3.5 h-3.5 text-[#38bdf8] shrink-0 mt-0.5" />
                <span>Av. Francisco Mota, 645, Alto de São Manoel – Mossoró/RN</span>
              </span>
            </div>
          </div>

          <div
            id="validar"
            className="pt-5 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-3 scroll-mt-20"
          >
            <span className="text-[#7ea1c4] leading-relaxed">
              &copy; {new Date().getFullYear()} Ecoclinic Medicina do Trabalho. Todos os direitos
              reservados.
            </span>

            <form
              onSubmit={handleQuickVerify}
              className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs sm:text-[11px] w-full md:w-auto"
            >
              <label htmlFor="footer-verify-code" className="text-[#8ba7c7] sm:whitespace-nowrap">
                Consultar código de laudo:
              </label>
              <div className="flex items-center gap-2 w-full sm:w-auto">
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
                  className="bg-white/[0.07] border border-white/15 rounded-lg px-3 py-2.5 sm:px-2.5 sm:py-1.5 min-h-[42px] sm:min-h-0 font-mono uppercase text-xs sm:text-[11px] text-white placeholder:text-[#6482a3] flex-1 min-w-0 sm:w-44 focus:outline-none focus:border-[#38bdf8] focus:bg-white/[0.12] transition-colors"
                />
                <button
                  type="submit"
                  disabled={!verifyCode.trim()}
                  className="px-4 sm:px-3 py-2.5 sm:py-1.5 min-h-[42px] sm:min-h-0 rounded-lg bg-white/12 hover:bg-[#1b72b8] border border-white/15 hover:border-[#38bdf8]/40 text-white active:scale-[0.96] font-semibold transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] disabled:opacity-40 shrink-0"
                >
                  OK
                </button>
              </div>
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
        <div className="flex-1 min-h-screen supports-[min-height:100dvh]:min-h-dvh flex items-center justify-center bg-[#f3f6fa]">
          <div className="w-7 h-7 border-2 border-[#1b72b8]/25 border-t-[#1b72b8] rounded-full animate-spin" />
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
