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

            <div className="px-4 pt-4 pb-2">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f3f6fa] border border-[#dce4ee] text-xs font-semibold text-[#124e82]">
                <PortalIcon className="w-4 h-4 text-[#1b72b8]" />
                <span>{portalLabel}</span>
              </div>
            </div>

            <nav className="flex-1 px-3 py-3 space-y-1">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#ebf3fc] text-[#124e82] font-semibold"
                        : "text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]"
                    }`}
                  >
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

            <div className="p-3 border-t border-[#dce4ee]">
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
        className={`hidden lg:flex sticky top-0 h-screen bg-white border-r border-[#dce4ee] flex-col shrink-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? "w-[74px]" : "w-[248px]"
        }`}
      >
        <div className="h-1 eco-stripe-bar w-full shrink-0" />

        {/* Logo + botão recolher */}
        <div
          className={`h-[68px] border-b border-[#dce4ee] flex items-center ${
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
            className="w-8 h-8 rounded-lg text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] flex items-center justify-center transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            ) : (
              <PanelLeftClose className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>

        {/* Contexto do portal */}
        {!collapsed && (
          <div className="px-4 pt-4 pb-1">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f3f6fa] border border-[#dce4ee]">
              <PortalIcon className="w-4 h-4 text-[#1b72b8] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0f172a] leading-tight truncate">
                  EcoPrev
                </p>
                <p className="text-[11px] text-[#475569] leading-tight truncate">
                  {portalLabel}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Links principais */}
        <nav className={`flex-1 py-4 space-y-1 ${collapsed ? "px-2.5" : "px-3"}`}>
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                className={`flex items-center gap-3 py-2.5 rounded-xl text-[13.5px] transition-colors ${
                  collapsed ? "justify-center px-0" : "px-3"
                } ${
                  active
                    ? "bg-[#ebf3fc] text-[#124e82] font-semibold shadow-[inset_3px_0_0_#1b72b8]"
                    : "text-[#475569] font-medium hover:bg-[#f8fafc] hover:text-[#0f172a]"
                }`}
              >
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
          className={`border-t border-[#dce4ee] py-3 ${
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
