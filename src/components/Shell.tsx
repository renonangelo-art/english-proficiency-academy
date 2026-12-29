'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as I from 'lucide-react';
import { supa, configured } from '@/lib/supa';
import { APP_NAME } from '@/lib/spec';
import { Spinner } from './ui';

export type Profile = { id: string; role: 'student' | 'teacher'; username: string; full_name: string; class_id: string | null; target_score: number; parent_email: string | null; parent_email_verified: boolean; archived: boolean; daily_goal: number; last_active: string | null; created_at: string };
const Ctx = createContext<{ profile: Profile; reload: () => void }>(null as any);
export const useMe = () => useContext(Ctx);

const NAV = {
  student: [['Dashboard', '/student', 'LayoutDashboard'], ['Practice Tests', '/student/practice', 'ClipboardList'], ['Mock Examinations', '/student/mocks', 'Timer'], ['My Assignments', '/student/assignments', 'CalendarCheck'], ['My Progress', '/student/progress', 'TrendingUp'], ['Mistake Review', '/student/mistakes', 'RotateCcw'], ['Teacher Feedback', '/student/feedback', 'MessageSquareText'], ['Achievements', '/student/achievements', 'Award'], ['Account Settings', '/student/settings', 'Settings']],
  teacher: [['Dashboard', '/teacher', 'LayoutDashboard'], ['Student Management', '/teacher/students', 'Users'], ['Class Management', '/teacher/classes', 'School'], ['Assignments', '/teacher/assignments', 'CalendarCheck'], ['Performance Analytics', '/teacher/analytics', 'BarChart3'], ['Assessment Centre', '/teacher/assessment', 'ClipboardCheck'], ['Question Bank', '/teacher/bank', 'Library'], ['Parent Reports', '/teacher/reports', 'FileText'], ['Settings', '/teacher/settings', 'Settings']],
} as Record<string, string[][]>;

export default function Shell({ role, children }: { role: 'student' | 'teacher'; children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null); const [open, setOpen] = useState(true); const [mobile, setMobile] = useState(false); const [dark, setDark] = useState(false); const [online, setOnline] = useState(true);
  const path = usePathname(); const router = useRouter();
  const load = async () => {
    if (!configured) return router.replace('/login');
    const { data } = await supa().auth.getSession(); if (!data.session) return router.replace('/login');
    const { data: p } = await supa().from('profiles').select('*').eq('id', data.session.user.id).single();
    if (!p || p.archived) { await supa().auth.signOut(); return router.replace('/login'); }
    if (p.role !== role) return router.replace(p.role === 'teacher' ? '/teacher' : '/student');
    setProfile(p as Profile); try { sessionStorage.setItem('epa:profile', JSON.stringify(p)); } catch {}
  };
  useEffect(() => { try { const c = JSON.parse(sessionStorage.getItem('epa:profile') || 'null'); if (c && c.role === role) setProfile(c); } catch {} load(); setDark(document.documentElement.classList.contains('dark')); setOpen(localStorage.sidebar !== '0'); const on = () => setOnline(true), off = () => setOnline(false); window.addEventListener('online', on); window.addEventListener('offline', off); setOnline(navigator.onLine); return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); }; }, []);
  useEffect(() => setMobile(false), [path]);
  const toggleDark = () => { const d = !dark; setDark(d); document.documentElement.classList.toggle('dark', d); localStorage.theme = d ? 'dark' : 'light'; };
  if (!profile) return <div className="min-h-screen grid place-items-center"><Spinner /></div>;
  const running = path.startsWith('/student/run');
  if (running) return <Ctx.Provider value={{ profile, reload: load }}>{!online && <Offline />}{children}</Ctx.Provider>;
  return <Ctx.Provider value={{ profile, reload: load }}>
    <div className="min-h-screen flex">
      <aside className={`no-print fixed md:sticky top-0 z-40 h-screen shrink-0 bg-navy text-white flex flex-col transition-all duration-200 ${open ? 'w-64' : 'w-[68px]'} ${mobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="flex items-center gap-2 px-4 h-16 border-b border-white/10"><div className="w-9 h-9 rounded-xl bg-teal-brand grid place-items-center shrink-0"><I.GraduationCap size={20} /></div>{open && <div className="leading-tight"><div className="font-bold text-sm">English Proficiency Academy</div><div className="text-[11px] text-white/60">{role === 'teacher' ? 'Teacher Portal' : 'Student Portal'}</div></div>}</div>
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5" aria-label="Main navigation">{NAV[role].map(([label, href, icon]) => { const Ico = (I as any)[icon]; const active = href === `/${role}` ? path === href : path.startsWith(href); return <Link key={href} href={href} title={label} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}><Ico size={18} className="shrink-0" />{open && label}</Link>; })}</nav>
        <div className="p-2 border-t border-white/10 space-y-0.5">
          <button onClick={toggleDark} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-white/70 hover:bg-white/10">{dark ? <I.Sun size={18} /> : <I.Moon size={18} />}{open && (dark ? 'Light mode' : 'Dark mode')}</button>
          <button onClick={() => { setOpen(!open); localStorage.sidebar = open ? '0' : '1'; }} className="hidden md:flex w-full items-center gap-3 px-3 py-2 rounded-xl text-sm text-white/70 hover:bg-white/10">{open ? <I.PanelLeftClose size={18} /> : <I.PanelLeftOpen size={18} />}{open && 'Collapse'}</button>
          <button onClick={async () => { sessionStorage.removeItem('epa:profile'); await supa().auth.signOut(); router.replace('/login'); }} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-white/70 hover:bg-white/10"><I.LogOut size={18} />{open && 'Sign out'}</button>
        </div>
      </aside>
      {mobile && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMobile(false)} />}
      <div className="flex-1 min-w-0">
        <header className="no-print sticky top-0 z-20 h-16 flex items-center gap-3 px-4 md:px-8 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
          <button className="md:hidden btn btn-ghost !p-2" onClick={() => setMobile(true)} aria-label="Open menu"><I.Menu size={18} /></button>
          <div className="flex-1 min-w-0 truncate text-sm muted hidden sm:block">{APP_NAME}</div>
          <div className="text-right leading-tight"><div className="text-sm font-semibold">{profile.full_name}</div><div className="text-[11px] muted">@{profile.username}</div></div>
          <div className="w-9 h-9 rounded-full bg-teal-brand text-white grid place-items-center font-bold">{profile.full_name[0]}</div>
        </header>
        {!online && <Offline />}
        <main className="p-4 md:p-8 max-w-7xl mx-auto fade">{children}</main>
      </div>
    </div></Ctx.Provider>;
}
const Offline = () => <div className="bg-amber-500 text-white text-sm text-center py-1.5 px-3">You are offline. Your answers are saved on this device and will sync when the connection returns.</div>;
