"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  Settings,
  FileKey2,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Menu,
  X,
  Stethoscope,
  Building2,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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

  const portalLabel = isDoctor ? "Portal do médico" : "Portal do parceiro";
  const PortalIcon = isDoctor ? Stethoscope : Building2;

  return (
    <>
      {/* Barra superior mobile (< lg) */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-white border-b border-[#dce4ee] px-4 flex items-center justify-between">
        <Link
          href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
          className="flex items-center gap-2.5"
        >
          <img
            src="/letterhead/ecoclinic-logo.png"
            alt="Ecoclinic Medicina do Trabalho"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu de navegação"
          className="w-10 h-10 rounded-lg border border-[#dce4ee] bg-[#f8fafc] text-[#0f172a] flex items-center justify-center hover:bg-[#ebf3fc] hover:text-[#1b72b8] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0f172a]/40 backdrop-blur-[2px] flex"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-full border-r border-[#dce4ee] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 eco-stripe-bar w-full shrink-0" />
            <div className="px-5 h-16 border-b border-[#dce4ee] flex items-center justify-between">
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                className="h-8 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar menu"
                className="w-9 h-9 rounded-lg text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-3.5 bg-gradient-to-r from-[#f4f8ff] to-[#fafcff] border-b border-[#e2eaf4]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#124e82] text-white shadow-[0_2px_8px_rgba(27,114,184,0.22)] ring-2 ring-[#dceafb] flex items-center justify-center shrink-0">
                  <PortalIcon className="w-[18px] h-[18px]" strokeWidth={2.1} />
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

            <nav className="flex-1 overflow-y-auto px-3 pt-4 pb-3 space-y-1">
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
                    className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-colors ${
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

            <div className="p-3 border-t border-[#dce4ee] shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#475569] hover:bg-[#fef2f2] hover:text-[#dc2626] transition-colors disabled:opacity-50"
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
                <span>{loggingOut ? "Saindo..." : "Sair da conta"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Sidebar fixa desktop (lg+) */}
      <aside
        className={`hidden lg:flex sticky top-0 self-start h-screen supports-[height:100dvh]:h-dvh bg-white border-r border-[#dce4ee] flex-col shrink-0 z-30 overflow-hidden transition-[width] duration-200 ease-out ${
          collapsed ? "w-[74px]" : "w-[252px]"
        }`}
      >
        <div className="h-1 eco-stripe-bar w-full shrink-0" />

        {/* Logo + botão recolher */}
        <div
          className={`h-[66px] border-b border-[#edf2f7] flex items-center shrink-0 ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <Link
              href={isDoctor ? "/doctor/dashboard" : "/partner/dashboard"}
              className="flex items-center min-w-0"
            >
              <img
                src="/letterhead/ecoclinic-logo.png"
                alt="Ecoclinic Medicina do Trabalho"
                className="h-8 w-auto object-contain"
              />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="w-8 h-8 rounded-lg border border-transparent text-[#64748b] hover:border-[#dce4ee] hover:bg-[#f4f8ff] hover:text-[#1b72b8] flex items-center justify-center transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            ) : (
              <PanelLeftClose className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>

        {/* Faixa de identidade do portal */}
        <div
          title={collapsed ? `EcoPrev — ${portalLabel}` : undefined}
          className={`bg-gradient-to-r from-[#f4f8ff] to-[#fafcff] border-b border-[#e2eaf4] shrink-0 select-none ${
            collapsed ? "py-3 px-2 flex justify-center" : "px-4 py-3.5"
          }`}
        >
          <div className={`flex items-center ${collapsed ? "justify-center" : "gap-3"}`}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1b72b8] to-[#124e82] text-white shadow-[0_2px_8px_rgba(27,114,184,0.22)] ring-2 ring-[#dceafb] flex items-center justify-center shrink-0">
              <PortalIcon className="w-[18px] h-[18px]" strokeWidth={2.1} />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#1b72b8] leading-none">
                  EcoPrev
                </span>
                <span className="block text-[13.5px] font-bold text-[#0f172a] tracking-[-0.015em] leading-tight mt-1 truncate">
                  {portalLabel}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Links principais */}
        <nav
          className={`flex-1 overflow-y-auto pt-4 pb-3 space-y-1 ${
            collapsed ? "px-2.5" : "px-3"
          }`}
        >
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748b]">
              Navegação
            </p>
          )}
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                className={`relative flex items-center gap-3 py-2.5 rounded-xl text-[13.5px] transition-colors ${
                  collapsed ? "justify-center px-0" : "px-3"
                } ${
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
                {!collapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Rodapé / Sair */}
        <div
          className={`border-t border-[#dce4ee] py-3 shrink-0 ${
            collapsed ? "px-2.5" : "px-3"
          }`}
        >
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? "Sair da conta" : undefined}
            className={`w-full flex items-center gap-3 py-2.5 rounded-xl text-[13.5px] font-medium text-[#475569] hover:bg-[#fef2f2] hover:text-[#dc2626] transition-colors disabled:opacity-50 ${
              collapsed ? "justify-center px-0" : "px-3"
            }`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && (
              <span>{loggingOut ? "Saindo..." : "Sair da conta"}</span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
