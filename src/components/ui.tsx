'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { band, DISCLAIMER } from '@/lib/spec';
import { X, Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'Loading…' }: { label?: string }) => <div className="flex items-center gap-2 muted p-6"><Loader2 className="animate-spin" size={18} />{label}</div>;
export const Err = ({ msg }: { msg?: string | null }) => (msg ? <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-3 py-2 text-sm">{msg}</div> : null);
export const Empty = ({ children }: { children: ReactNode }) => <div className="muted text-sm p-6 text-center">{children}</div>;
export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) {
  return <div className="card p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold muted uppercase tracking-wide">{label}</span>{icon && <span className="text-teal-brand">{icon}</span>}</div><div className="text-2xl font-bold mt-1">{value}</div>{sub && <div className="text-xs muted mt-0.5">{sub}</div>}</div>;
}
export function Ring({ value, size = 96, label, color }: { value: number | null; size?: number; label?: string; color?: string }) {
  const r = (size - 12) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value ?? 0));
  return <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label || 'Progress'} ${value ?? 0}%`}>
    <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth="10" fill="none" /><circle cx={size / 2} cy={size / 2} r={r} stroke={color || band(value).color} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset .6s ease' }} /></svg>
    <div className="absolute text-center leading-tight"><div className="font-bold" style={{ fontSize: size / 4.5 }}>{value == null ? '—' : `${value}%`}</div>{label && <div className="muted" style={{ fontSize: Math.max(9, size / 10) }}>{label}</div>}</div></div>;
}
export const Bar = ({ value, color }: { value: number | null; color?: string }) => <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden" role="progressbar" aria-valuenow={value ?? 0} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%`, background: color || band(value).color, transition: 'width .5s ease' }} /></div>;
export const Pill = ({ value }: { value: number | null | undefined }) => { const b = band(value); return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap" style={{ background: b.color + '1f', color: b.color }}>{b.emoji} {value == null ? b.label : `${value}% · ${b.label}`}</span>; };
export const Tag = ({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'teal' | 'amber' | 'red' | 'green' }) => { const m = { slate: '#64748b', teal: '#0d9488', amber: '#b45309', red: '#dc2626', green: '#059669' }[tone]; return <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap" style={{ background: m + '1f', color: m }}>{children}</span>; };
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); if (open) window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center p-4 overflow-auto fade" onClick={onClose}><div role="dialog" aria-modal="true" aria-label={title} className={`card p-5 w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} my-8`} onClick={e => e.stopPropagation()}><div className="flex items-center justify-between mb-3"><h2 className="font-bold text-lg">{title}</h2><button className="btn btn-ghost !p-1.5" onClick={onClose} aria-label="Close"><X size={16} /></button></div>{children}</div></div>;
}
export const Disclaimer = ({ className = '' }: { className?: string }) => <p className={`text-[11px] leading-relaxed muted ${className}`}><strong>Important:</strong> {DISCLAIMER}</p>;
export const PageTitle = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => <div className="flex flex-wrap items-end justify-between gap-3 mb-5"><div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{sub && <p className="muted text-sm mt-0.5">{sub}</p>}</div>{right}</div>;
// Sortable + searchable table
export function DataTable<T extends Record<string, any>>({ rows, cols, search, empty = 'Nothing to show yet.', onRow }: { rows: T[]; cols: { key: string; label: string; render?: (r: T) => ReactNode; sort?: (r: T) => any }[]; search?: (r: T) => string; empty?: string; onRow?: (r: T) => void }) {
  const [q, setQ] = useState(''); const [s, setS] = useState<{ k: string; d: 1 | -1 } | null>(null);
  let list = search && q ? rows.filter(r => search(r).toLowerCase().includes(q.toLowerCase())) : rows;
  if (s) { const col = cols.find(c => c.key === s.k)!; const f = col.sort || ((r: T) => r[s.k]); list = [...list].sort((a, b) => { const x = f(a), y = f(b); return (x == null ? 1 : y == null ? -1 : x > y ? 1 : x < y ? -1 : 0) * s.d; }); }
  return <div>{search && <input className="input mb-3 max-w-xs" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search table" />}
    <div className="overflow-x-auto"><table className="tbl"><thead><tr>{cols.map(c => <th key={c.key} onClick={() => setS(p => ({ k: c.key, d: p?.k === c.key && p.d === 1 ? -1 : 1 }))} style={{ cursor: 'pointer' }}>{c.label}{s?.k === c.key ? (s.d === 1 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead>
      <tbody>{list.map((r, i) => <tr key={r.id || i} onClick={() => onRow?.(r)} className={onRow ? 'cursor-pointer hover:bg-[var(--bg)]' : ''}>{cols.map(c => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody></table></div>{!list.length && <Empty>{empty}</Empty>}</div>;
}
