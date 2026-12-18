"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  Settings,
  FileKey2,
  LogOut,
  Menu,
  X,
  Building2,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  // Exibir barra lateral exclusivamente nas áreas autenticadas (médico e parceiro)
  if (
    !pathname ||
    (!pathname.startsWith("/doctor") && !pathname.startsWith("/partner"))
  ) {
    return null;
  }

  const isDoctor = pathname.startsWith("/doctor");

  const navItems = isDoctor
    ? [
        {
          name: "Fila pericial",
          href: "/doctor/dashboard",
          icon: LayoutDashboard,
          match: (p: string) =>
            p === "/doctor/dashboard" || p.startsWith("/doctor/review"),
        },
        {
          name: "Perfil e certificado A1",
          href: "/doctor/settings",
          icon: FileKey2,
          match: (p: string) => p === "/doctor/settings",
        },
      ]
    : [
        {
          name: "Meus atendimentos",
          href: "/partner/dashboard",
          icon: LayoutDashboard,
          match: (p: string) => p === "/partner/dashboard",
        },
        {
          name: "Novo atendimento",
          href: "/partner/new-case",
          icon: FilePlus2,
          match: (p: string) => p === "/partner/new-case",
        },
        {
          name: "Dados da empresa",
          href: "/partner/settings",
          icon: Settings,
          match: (p: string) => p === "/partner/settings",
        },
      ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Prossegue para tela inicial mesmo em falha de rede
    } finally {
      window.location.href = "/";
    }
  };

  const portalLabel = "Portal do parceiro";

  return (
    <>
      {/* Barra superior mobile (< lg) */}
      <header className="lg:hidden sticky top-0 z-40 glass-chrome border-b border-[#0a192f]/[0.09] pt-[env(safe-area-inset-top,0px)]">
        <div className="h-1 eco-stripe-bar w-full" />
        <div className="h-14 pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] flex items-center justify-between gap-3">
          <Link
            href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
            className="flex items-center gap-2.5 min-h-[44px] min-w-0"
          >
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              width={296}
              height={152}
              className="h-7 w-auto object-contain shrink-0"
            />
            <span className="h-5 w-px bg-[#0a192f]/12 shrink-0" />
            <span className="text-[13px] font-extrabold tracking-tight text-[#071a2f] truncate">
              EcoPrev
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="w-11 h-11 rounded-xl bg-[#071a2f] text-white shadow-[0_4px_12px_-2px_rgba(7,26,47,0.35)] ring-1 ring-inset ring-white/15 flex items-center justify-center active:scale-[0.96] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#071a2f]/50 backdrop-blur-[2px] flex overscroll-contain modal-backdrop"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="w-72 max-w-[85vw] bg-gradient-to-b from-[#071a2f] via-[#0a2340] to-[#081b31] text-white h-screen supports-[height:100dvh]:h-dvh pt-[env(safe-area-inset-top,0px)] pl-[env(safe-area-inset-left,0px)] border-r border-white/10 shadow-2xl flex flex-col drawer-panel-left overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 eco-stripe-bar w-full shrink-0" />
            <div className="px-4 border-b border-white/10">
              <div className="h-16 flex items-center justify-between gap-2">
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm">
                  <img
                    src="/letterhead/ecoclinic-logo.png"
                    alt="Ecoclinic Medicina do Trabalho"
                    width={296}
                    height={152}
                    className="h-6 w-auto object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                  className="w-11 h-11 rounded-xl text-[#94a3b8] hover:bg-white/10 hover:text-white active:scale-[0.96] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] flex items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!isDoctor && (
              <div className="px-4 py-3.5 bg-white/[0.04] border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] text-white shadow-[0_4px_14px_rgba(56,189,248,0.3)] ring-1 ring-white/25 flex items-center justify-center shrink-0">
                    <Building2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc] leading-none">
                      EcoPrev
                    </span>
                    <span className="block text-[13.5px] font-bold text-white tracking-[-0.015em] leading-tight mt-1 truncate">
                      {portalLabel}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-3 space-y-1">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7ea1c4]">
                Navegação
              </p>
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-xl text-sm active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] ${
                      active
                        ? "bg-[#1b72b8]/30 text-white font-semibold ring-1 ring-inset ring-[#60a5fa]/35"
                        : "text-[#cbd5e1] font-medium hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                      />
                    )}
                    <item.icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        active ? "text-[#7dd3fc]" : "text-[#8ba7c7]"
                      }`}
                      strokeWidth={active ? 2.2 : 1.85}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-xl text-sm font-medium text-[#cbd5e1] hover:bg-[#ef4444]/15 hover:text-[#fca5a5] active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] disabled:opacity-50"
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
                <span>{loggingOut ? "Saindo..." : "Sair da conta"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Espaçador fixo no desktop para evitar deslocamento do conteúdo ao expandir */}
      <div className="hidden lg:block w-[76px] shrink-0" aria-hidden="true" />

      {/* Camada fixa desktop (lg+) — rail midnight navy, expansão via clip-path + transform */}
      <div className="hidden lg:block fixed top-0 left-0 h-screen supports-[height:100dvh]:h-dvh w-[280px] z-40 pointer-events-none">
        <aside
          aria-label="Menu lateral principal"
          className="group/sidebar peer pointer-events-auto relative h-full w-[252px] bg-[radial-gradient(ellipse_120%_45%_at_0%_0%,rgba(56,189,248,0.16),transparent_60%),linear-gradient(180deg,#071a2f_0%,#0a2340_55%,#061629_100%)] text-white flex flex-col overflow-hidden [clip-path:inset(0_176px_0_0)] hover:[clip-path:inset(0_0_0_0)] has-[:focus-visible]:[clip-path:inset(0_0_0_0)] transition-[clip-path] duration-200 hover:duration-[240ms] ease-[var(--ease-out)]"
        >
          <div className="h-1 eco-stripe-bar w-full shrink-0" />

          {/* Logo Ecoclinic em badge branco nítido */}
          <div className="h-[68px] border-b border-white/10 flex items-center shrink-0 pl-[10px]">
            <Link
              href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
              className="inline-flex items-center justify-center bg-white rounded-xl px-1.5 py-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.22)] origin-left transition-transform duration-[220ms] ease-[var(--ease-out)] group-hover/sidebar:translate-x-[6px] group-hover/sidebar:scale-[1.16] group-has-[:focus-visible]/sidebar:translate-x-[6px] group-has-[:focus-visible]/sidebar:scale-[1.16]"
            >
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                width={296}
                height={152}
                className="h-[22px] w-auto max-w-none object-contain"
              />
            </Link>
            <div className="ml-6 min-w-0 whitespace-nowrap opacity-0 -translate-x-1 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[200ms] ease-[var(--ease-out)]">
              <span className="block text-[13px] font-extrabold tracking-tight text-white leading-none">
                EcoPrev
              </span>
              <span className="block text-[10px] font-medium text-[#7dd3fc] leading-none mt-1">
                Ecoclinic
              </span>
            </div>
          </div>

          {/* Faixa de identidade do portal (exibida apenas no portal do parceiro) */}
          {!isDoctor && (
            <div className="bg-white/[0.04] border-b border-white/10 shrink-0 select-none py-3.5 px-[20px]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] text-white shadow-[0_4px_14px_rgba(56,189,248,0.28)] ring-1 ring-white/25 flex items-center justify-center shrink-0">
                  <Building2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0 whitespace-nowrap opacity-0 -translate-x-1 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[200ms] ease-[var(--ease-out)]">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc] leading-none">
                    EcoPrev
                  </span>
                  <span className="block text-[13.5px] font-bold text-white tracking-[-0.015em] leading-tight mt-1 truncate">
                    {portalLabel}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Links principais */}
          <nav className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pt-4 pb-3 space-y-1.5 px-3">
            <p className="h-5 px-[17px] text-[10px] font-bold uppercase tracking-[0.12em] text-[#7ea1c4] whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100 transition-opacity duration-[120ms] group-hover/sidebar:duration-[180ms] select-none">
              Navegação
            </p>
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group/item relative flex items-center gap-3 pl-[17px] pr-3 py-2.5 rounded-xl text-[13.5px] whitespace-nowrap active:scale-[0.97] [clip-path:inset(0_176px_0_0_round_0.75rem)] group-hover/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] group-has-[:focus-visible]/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] transition-[clip-path,transform,background-color,color] duration-200 group-hover/sidebar:duration-[240ms] ease-[var(--ease-out)] ${
                    active
                      ? "bg-[#1b72b8]/32 text-white font-semibold"
                      : "text-[#c5d5e8] font-medium hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.9)]"
                    />
                  )}
                  <item.icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors duration-150 ${
                      active
                        ? "text-[#7dd3fc]"
                        : "text-[#8ba7c7] group-hover/item:text-[#bae6fd]"
                    }`}
                    strokeWidth={active ? 2.2 : 1.85}
                  />
                  <span className="truncate opacity-0 -translate-x-1 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[180ms] ease-[var(--ease-out)]">
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Rodapé / Sair */}
          <div className="border-t border-white/10 py-3 px-3 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-3 pl-[17px] pr-3 py-2.5 rounded-xl text-[13.5px] font-medium whitespace-nowrap text-[#c5d5e8] hover:bg-[#ef4444]/16 hover:text-[#fca5a5] active:scale-[0.97] [clip-path:inset(0_176px_0_0_round_0.75rem)] group-hover/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] group-has-[:focus-visible]/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] transition-[clip-path,transform,background-color,color] duration-200 group-hover/sidebar:duration-[240ms] ease-[var(--ease-out)] disabled:opacity-50"
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
              <span className="opacity-0 -translate-x-1 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[180ms] ease-[var(--ease-out)]">
                {loggingOut ? "Saindo..." : "Sair da conta"}
              </span>
            </button>
          </div>
        </aside>

        {/* Borda direita e sombra suave sincronizadas via transform + opacity */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[75px] h-full w-px bg-[#0f3a68] peer-hover:bg-white/15 peer-hover:translate-x-[176px] peer-has-[:focus-visible]:translate-x-[176px] transition-[transform,background-color] duration-200 peer-hover:duration-[240ms] ease-[var(--ease-out)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[76px] h-full w-8 bg-gradient-to-r from-[#071a2f]/30 via-[#071a2f]/10 to-transparent opacity-0 peer-hover:opacity-100 peer-has-[:focus-visible]:opacity-100 peer-hover:translate-x-[176px] peer-has-[:focus-visible]:translate-x-[176px] transition-[transform,opacity] duration-200 peer-hover:duration-[240ms] ease-[var(--ease-out)]"
        />
      </div>
    </>
  );
}
