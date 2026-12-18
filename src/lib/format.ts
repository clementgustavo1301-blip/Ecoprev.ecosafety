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

const IGNORED_NAME_PARTS = new Set([
  'da',
  'de',
  'do',
  'dos',
  'das',
  'e',
  'jr',
  'jr.',
  'junior',
  'júnior',
  'sr',
  'sr.',
  'filho',
  'neto',
  'ii',
  'iii',
  'iv',
]);

function firstGrapheme(word: string): string {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('pt-BR', { granularity: 'grapheme' });
    const first = seg.segment(word)[Symbol.iterator]().next().value;
    return first ? first.segment : word.charAt(0);
  }
  return Array.from(word)[0] || '';
}

export function getInitials(name?: string | null): string {
  if (!name) return '?';
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !IGNORED_NAME_PARTS.has(w.toLowerCase()));
  if (words.length === 0) return firstGrapheme(name.trim()).toUpperCase() || '?';
  if (words.length === 1) return firstGrapheme(words[0]).toUpperCase();
  return `${firstGrapheme(words[0])}${firstGrapheme(words[words.length - 1])}`.toUpperCase();
}

const AVATAR_TONES = [
  'bg-gradient-to-br from-[#e0f2fe] to-[#bae6fd] text-[#0c4a6e] ring-[#0284c7]/20',
  'bg-gradient-to-br from-[#e0e7ff] to-[#c7d2fe] text-[#1e3a8a] ring-[#4f46e5]/20',
  'bg-gradient-to-br from-[#ccfbf1] to-[#99f6e4] text-[#115e59] ring-[#0d9488]/20',
  'bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] text-[#1e40af] ring-[#1d4ed8]/20',
];

export function getAvatarTone(seed?: string | null): string {
  const s = (seed || '').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}
