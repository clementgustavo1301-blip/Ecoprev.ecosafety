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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
      <header className="lg:hidden sticky top-0 z-40 glass-chrome border-b border-[#dce4ee] px-4 pt-[env(safe-area-inset-top,0px)]">
        <div className="h-14 flex items-center justify-between">
          <Link
            href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
            className="flex items-center gap-2.5"
          >
            <img
              src="/letterhead/ecoclinic-logo.png"
              alt="Ecoclinic Medicina do Trabalho"
              width={296}
              height={152}
              className="h-7 w-auto object-contain"
            />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            className="w-10 h-10 rounded-lg border border-[#dce4ee] bg-[#f8fafc] text-[#0f172a] flex items-center justify-center hover:bg-[#ebf3fc] hover:text-[#1b72b8] active:scale-[0.97] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)]"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0f172a]/40 backdrop-blur-[2px] flex modal-backdrop"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-screen supports-[height:100dvh]:h-dvh border-r border-[#dce4ee] shadow-2xl flex flex-col drawer-panel-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 eco-stripe-bar w-full shrink-0" />
            <div className="px-5 pt-[env(safe-area-inset-top,0px)] border-b border-[#dce4ee]">
              <div className="h-16 flex items-center justify-between">
                <img
                  src="/letterhead/ecoclinic-logo.png"
                  alt="Ecoclinic Medicina do Trabalho"
                  width={296}
                  height={152}
                  className="h-8 w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                  className="w-9 h-9 rounded-lg text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a] active:scale-[0.97] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!isDoctor && (
              <div className="px-4 py-3.5 bg-gradient-to-r from-[#f4f8ff] to-[#fafcff] border-b border-[#e2eaf4]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#124e82] text-white shadow-[0_2px_8px_rgba(27,114,184,0.22)] ring-2 ring-[#dceafb] flex items-center justify-center shrink-0">
                    <Building2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#1b72b8] leading-none">
                      EcoPrev
                    </span>
                    <span className="block text-[13.5px] font-bold text-[#0f172a] tracking-[-0.015em] leading-tight mt-1 truncate">
                      {portalLabel}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-3 space-y-1">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748b]">
                Navegação
              </p>
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] ${
                      active
                        ? "bg-[#ebf3fc] text-[#124e82] font-semibold"
                        : "text-[#475569] font-medium hover:bg-[#f4f7fb] hover:text-[#0f172a]"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#1b72b8]"
                      />
                    )}
                    <item.icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        active ? "text-[#1b72b8]" : "text-[#64748b]"
                      }`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-[#dce4ee] shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#475569] hover:bg-[#fef2f2] hover:text-[#dc2626] active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] disabled:opacity-50"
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

      {/* Camada fixa desktop (lg+) — expansão via clip-path + transform (sem reflow de largura/padding/altura) */}
      <div className="hidden lg:block fixed top-0 left-0 h-screen supports-[height:100dvh]:h-dvh w-[280px] z-40 pointer-events-none">
        <aside
          aria-label="Menu lateral principal"
          className="group/sidebar peer pointer-events-auto relative h-full w-[252px] bg-white flex flex-col overflow-hidden [clip-path:inset(0_176px_0_0)] hover:[clip-path:inset(0_0_0_0)] has-[:focus-visible]:[clip-path:inset(0_0_0_0)] transition-[clip-path] duration-200 hover:duration-[240ms] ease-[var(--ease-out)]"
        >
          <div className="h-1 eco-stripe-bar w-full shrink-0" />

          {/* Logo Ecoclinic — anima apenas transform (scale/translate) em vez de padding/height */}
          <div
            className={`h-[66px] border-b flex items-center shrink-0 pl-[12px] ${
              isDoctor ? "border-[#dce4ee]" : "border-[#edf2f7]"
            }`}
          >
            <Link
              href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
              className="flex items-center min-w-0 origin-left transition-transform duration-[220ms] ease-[var(--ease-out)] group-hover/sidebar:translate-x-[8px] group-hover/sidebar:scale-[1.22] group-has-[:focus-visible]/sidebar:translate-x-[8px] group-has-[:focus-visible]/sidebar:scale-[1.22]"
            >
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                width={296}
                height={152}
                className="h-[26px] w-auto max-w-none object-contain"
              />
            </Link>
          </div>

          {/* Faixa de identidade do portal (exibida apenas no portal do parceiro) */}
          {!isDoctor && (
            <div className="bg-gradient-to-r from-[#f4f8ff] to-[#fafcff] border-b border-[#e2eaf4] shrink-0 select-none py-3.5 px-[20px]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#124e82] text-white shadow-[0_2px_8px_rgba(27,114,184,0.22)] ring-2 ring-[#dceafb] flex items-center justify-center shrink-0">
                  <Building2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0 whitespace-nowrap opacity-0 -translate-x-1 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[200ms] ease-[var(--ease-out)]">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#1b72b8] leading-none">
                    EcoPrev
                  </span>
                  <span className="block text-[13.5px] font-bold text-[#0f172a] tracking-[-0.015em] leading-tight mt-1 truncate">
                    {portalLabel}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Links principais */}
          <nav className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pt-4 pb-3 space-y-1 px-3">
            <p className="h-5 px-[17px] text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748b] whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100 transition-opacity duration-[120ms] group-hover/sidebar:duration-[180ms] select-none">
              Navegação
            </p>
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-3 pl-[17px] pr-3 py-2.5 rounded-xl text-[13.5px] whitespace-nowrap active:scale-[0.97] [clip-path:inset(0_176px_0_0_round_0.75rem)] group-hover/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] group-has-[:focus-visible]/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] transition-[clip-path,transform,background-color,color] duration-200 group-hover/sidebar:duration-[240ms] ease-[var(--ease-out)] ${
                    active
                      ? "bg-[#ebf3fc] text-[#124e82] font-semibold"
                      : "text-[#475569] font-medium hover:bg-[#f4f7fb] hover:text-[#0f172a]"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#1b72b8]"
                    />
                  )}
                  <item.icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? "text-[#1b72b8]" : "text-[#64748b]"
                    }`}
                  />
                  <span className="truncate opacity-0 -translate-x-1 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[180ms] ease-[var(--ease-out)]">
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Rodapé / Sair */}
          <div className="border-t border-[#dce4ee] py-3 px-3 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-3 pl-[17px] pr-3 py-2.5 rounded-xl text-[13.5px] font-medium whitespace-nowrap text-[#475569] hover:bg-[#fef2f2] hover:text-[#dc2626] active:scale-[0.97] [clip-path:inset(0_176px_0_0_round_0.75rem)] group-hover/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] group-has-[:focus-visible]/sidebar:[clip-path:inset(0_0_0_0_round_0.75rem)] transition-[clip-path,transform,background-color,color] duration-200 group-hover/sidebar:duration-[240ms] ease-[var(--ease-out)] disabled:opacity-50"
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              <span className="opacity-0 -translate-x-1 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-has-[:focus-visible]/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:translate-x-0 transition-[opacity,transform] duration-[120ms] group-hover/sidebar:duration-[180ms] ease-[var(--ease-out)]">
                {loggingOut ? "Saindo..." : "Sair da conta"}
              </span>
            </button>
          </div>
        </aside>

        {/* Borda direita e sombra suave sincronizadas via transform + opacity (sem repintar box-shadow) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[75px] h-full w-px bg-[#dce4ee] peer-hover:bg-[#cbd5e1] peer-hover:translate-x-[176px] peer-has-[:focus-visible]:translate-x-[176px] transition-[transform,background-color] duration-200 peer-hover:duration-[240ms] ease-[var(--ease-out)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[76px] h-full w-7 bg-gradient-to-r from-[#0f172a]/[0.09] via-[#0f172a]/[0.03] to-transparent opacity-0 peer-hover:opacity-100 peer-has-[:focus-visible]:opacity-100 peer-hover:translate-x-[176px] peer-has-[:focus-visible]:translate-x-[176px] transition-[transform,opacity] duration-200 peer-hover:duration-[240ms] ease-[var(--ease-out)]"
        />
      </div>
    </>
  );
}
