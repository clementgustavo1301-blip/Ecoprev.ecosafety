"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  ArrowLeft,
  Save,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  FileCheck2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

export default function PartnerSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchingCnpj, setFetchingCnpj] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [cnpj, setCnpj] = useState("");
  const [name, setName] = useState("");
  const [tradeName, setTradeName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");

  const formatCnpj = (val: string) => {
    const raw = val.replace(/\D/g, "").slice(0, 14);
    if (raw.length <= 2) return raw;
    if (raw.length <= 5) return `${raw.slice(0, 2)}.${raw.slice(2)}`;
    if (raw.length <= 8) return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5)}`;
    if (raw.length <= 12)
      return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5, 8)}/${raw.slice(8)}`;
    return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5, 8)}/${raw.slice(8, 12)}-${raw.slice(12, 14)}`;
  };

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        const data = await res.json();
        if (data.user) {
          setCnpj(data.user.cnpj ? formatCnpj(data.user.cnpj) : "");
          setName(data.user.name || "");
          setTradeName(data.user.tradeName || data.user.name || "");
          setPhone(data.user.phone || "");
          setAddress(data.user.address || "");
          setEmail(data.user.email || "");
        }
      } catch (err) {
        console.error("Erro ao carregar perfil:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleFetchCnpj = async () => {
    const clean = cnpj.replace(/\D/g, "");
    if (clean.length !== 14) {
      setErrorMsg("O CNPJ deve conter 14 dígitos.");
      return;
    }

    setFetchingCnpj(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/cnpj/${clean}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || "Não foi possível consultar os dados deste CNPJ na Receita Federal."
        );
      }

      if (data.companyName) setName(data.companyName);
      if (data.tradeName) setTradeName(data.tradeName);
      if (data.phone) setPhone(data.phone);
      if (data.address) setAddress(data.address);

      setSuccessMsg("Dados da empresa carregados a partir da Receita Federal.");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao consultar CNPJ.");
    } finally {
      setFetchingCnpj(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cnpj, name, tradeName, phone, address }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Falha ao salvar dados.");
      }

      setSuccessMsg(data.message || "Dados atualizados com sucesso.");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao atualizar dados.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
        <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6" aria-busy="true" aria-label="Carregando dados da empresa">
          <div className="h-5 w-48 max-w-full skeleton" />
          <div className="space-y-2">
            <div className="h-8 w-56 max-w-full skeleton" />
            <div className="h-4 w-96 max-w-full skeleton" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-8 surface-sheet rounded-2xl p-4 sm:p-6 space-y-5">
              <div className="h-10 w-full skeleton" />
              <div className="h-10 w-full skeleton" />
              <div className="h-10 w-full skeleton" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-10 skeleton" />
                <div className="h-10 skeleton" />
              </div>
              <div className="h-16 w-full skeleton" />
            </div>
            <div className="lg:col-span-4 surface-sheet rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="h-4 w-40 max-w-full skeleton" />
              <div className="h-32 w-full skeleton rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full bg-[#eef3f9] px-4 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-10 lg:py-8">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
        <div>
          <Link
            href="/partner/dashboard"
            className="inline-flex items-center gap-2 py-1 min-h-[36px] text-sm font-semibold text-[#425466] hover:text-[#0f4c81] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para meus atendimentos</span>
          </Link>
        </div>

        <header className="surface-dark-hero rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-dark opacity-40"
          />
          <div className="relative z-10 flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#38bdf8] to-[#1b72b8] ring-1 ring-white/25 text-white shadow-[0_6px_16px_-4px_rgba(56,189,248,0.45)] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Cadastro da empresa
              </span>
              <h1 className="text-xl sm:text-[28px] font-extrabold text-white tracking-[-0.02em]">
                Dados da empresa
              </h1>
              <p className="text-sm text-[#cfe4fa]">
                Gerencie a Razão Social, CNPJ e endereço exibidos na identificação de cada laudo
                pericial emitido.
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
          <form
            onSubmit={handleSave}
            className="lg:col-span-8 surface-sheet rounded-2xl overflow-hidden"
          >
            <div className="h-1 eco-stripe-bar w-full" />
            <div className="px-4 sm:px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <h2 className="text-sm font-bold text-[#0f172a]">
                Cadastro corporativo
              </h2>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mb-1.5">
                  <label className="text-[13px] font-semibold text-[#1e293b]">
                    CNPJ da empresa
                  </label>
                  <span className="text-xs font-medium text-[#1b72b8]">
                    Consulta Receita Federal
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={cnpj}
                    onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                    placeholder="00.000.000/0001-00"
                    maxLength={18}
                    className="input-field font-mono flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleFetchCnpj}
                    disabled={fetchingCnpj || cnpj.replace(/\D/g, "").length !== 14}
                    className="btn-secondary btn-label-stack w-full sm:w-auto px-4 py-2.5 sm:py-0 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-semibold shrink-0 disabled:opacity-45"
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                        fetchingCnpj ? "invisible" : "visible"
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#1b72b8]" />
                      <span>Puxar Receita</span>
                    </span>
                    {fetchingCnpj && (
                      <div
                        aria-label="Consultando Receita Federal"
                        className="w-4 h-4 border-2 border-[#1b72b8]/30 border-t-[#1b72b8] rounded-full animate-spin"
                      />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1e293b] mb-1.5">
                  Razão social
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome empresarial oficial"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1e293b] mb-1.5">
                  Nome fantasia
                </label>
                <input
                  type="text"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  placeholder="Nome exibido no painel"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#1b72b8]" />
                    <span>Telefone de contato</span>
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

              <div>
                <label className="text-[13px] font-semibold text-[#1e293b] mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1b72b8]" />
                  <span>Endereço completo</span>
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rua, número, bairro, cidade/UF, CEP"
                  className="input-field resize-none"
                />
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

          {/* Prévia corporativa lateral */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-8">
            <div className="surface-sheet rounded-2xl p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#1b72b8]" />
                <h3 className="text-sm font-bold text-[#0f172a]">
                  Identificação nos laudos
                </h3>
              </div>

              <div className="bg-[#f4f8ff] border border-[#c7ddf7] border-l-[3px] border-l-[#1b72b8] rounded-xl p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#c7ddf7] text-[#1b72b8] flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-bold text-[#0f172a] leading-snug min-w-0 [overflow-wrap:anywhere]">
                    {tradeName || name || "Nome da empresa"}
                  </p>
                </div>

                <p className="font-mono text-xs font-semibold text-[#124e82] tabular-nums">
                  {cnpj || "00.000.000/0001-00"}
                </p>

                {tradeName && name && name !== tradeName && (
                  <p className="text-xs text-[#475569] [overflow-wrap:anywhere]">
                    <span className="text-[#64748b]">Razão social: </span>
                    {name}
                  </p>
                )}

                {address && (
                  <p className="text-xs text-[#475569] flex items-start gap-1.5 pt-2 border-t border-[#d5e4ff]">
                    <MapPin className="w-3.5 h-3.5 text-[#1b72b8] shrink-0 mt-0.5" />
                    <span>{address}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 text-xs text-[#475569] leading-relaxed space-y-1.5">
              <p className="font-bold text-[#0f172a] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0b8765]" />
                <span>Validade documental</span>
              </p>
              <p>
                Razão social, CNPJ e endereço constam no cabeçalho de identificação da empresa
                solicitante em cada parecer médico-pericial gerado.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
