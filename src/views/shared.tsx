import type { ReactNode } from 'react';
import type { Severity } from '../lib/engine';

export const LEVEL_RU: Record<Severity, string> = {
  high: 'Высокий риск',
  medium: 'Средний риск',
  low: 'Низкий риск',
};

export const LEVEL_COLOR: Record<Severity, string> = {
  high: 'var(--danger)',
  medium: 'var(--warn)',
  low: 'var(--accent)',
};

export function LevelPill({ level }: { level: Severity }) {
  return <span className={`pill ${level}`}>{LEVEL_RU[level]}</span>;
}

export function Meter({ score, level }: { score: number; level: Severity }) {
  return (
    <div className="meter" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${score}%`, background: LEVEL_COLOR[level] }} />
    </div>
  );
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function daysAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 86400000;
  if (diff < 1) return 'сегодня';
  if (diff < 2) return 'вчера';
  return `${Math.floor(diff)} дн. назад`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}

export function downloadCsv(name: string, rows: (string | number)[][]): void {
  const body = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const blob = new Blob([`${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function SectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 className="sec" id={id}>
      {children}
    </h2>
  );
}
