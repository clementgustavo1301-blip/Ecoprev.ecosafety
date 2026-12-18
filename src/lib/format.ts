const ptPluralRules = new Intl.PluralRules('pt-BR');
const ptNumberFormat = new Intl.NumberFormat('pt-BR');

export function pluralizePt(count: number, singular: string, plural: string): string {
  return ptPluralRules.select(Math.abs(count)) === 'one' ? singular : plural;
}

export function formatNumberPt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return ptNumberFormat.format(value);
}

export function formatCountPt(count: number, singular: string, plural: string): string {
  return `${formatNumberPt(count)} ${pluralizePt(count, singular, plural)}`;
}

export function formatCnpj(val?: string | null): string {
  if (!val) return '';
  const c = val.replace(/\D/g, '');
  if (c.length !== 14) return val;
  return c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

export function formatCrm(crm?: string | null, fallback = ''): string {
  if (!crm || !crm.trim()) return fallback;
  const clean = crm.trim();
  return /^crm\b/i.test(clean) ? clean : `CRM ${clean}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
