'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Calendar, Cpu, Download, FileText, Lock, LogOut, MessageSquare, Monitor, RefreshCw, Share2, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError } from '@/lib/api';
import type { AdminStats } from '@/types';

const card = 'rounded-3xl border border-neutral-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/60';
const PLATFORM_LABEL: Record<string, string> = { windows: 'Windows', 'macos-arm64': 'macOS Apple Silicon', macos: 'macOS', other: 'Not played yet' };
const label = (p: string | null) => (p ? PLATFORM_LABEL[p] ?? p : '—');

function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
      setPassword('');
    }
  };

  const field = 'w-full rounded-2xl border border-neutral-300 bg-transparent px-4 py-3 text-base focus:border-neutral-950 focus:outline-none dark:border-neutral-700 dark:focus:border-white';
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className={`${card} w-full max-w-sm`}>
        <Lock className="mx-auto h-8 w-8" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-4 text-center text-lg font-bold">Admin sign-in</h1>
        {error && (
          <p role="alert" className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}
        <label htmlFor="admin-email" className="mb-1.5 mt-5 block text-sm font-semibold">E-mail</label>
        <input id="admin-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <label htmlFor="admin-password" className="mb-1.5 mt-4 block text-sm font-semibold">Password</label>
        <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button type="submit" disabled={busy} className="btn-primary mt-6 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link href="/" className="mt-4 flex min-h-11 items-center justify-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to the site
        </Link>
      </form>
    </div>
  );
}

function Bars({ title, icon, data, total }: { title: string; icon: React.ReactNode; data: [string, number][]; total: number }) {
  return (
    <div className={card}>
      <div className="mb-4 flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <div className="space-y-4">
        {data.length === 0 && <p className="text-xs text-neutral-500">No data yet</p>}
        {data.map(([k, v]) => {
          const pct = Math.round((v / Math.max(total, 1)) * 100);
          return (
            <div key={k} className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">{k}</span>
                <span className="font-semibold">{v} ({pct}%)</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-neutral-900 dark:bg-white" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminPortal() {
  const { user, isAdmin, isLoading: authLoading, logout } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('ALL');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await api.admin.stats());
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) logout();
      setError(err instanceof Error ? err.message : 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (isAdmin) fetchStats();
  }, [isAdmin, fetchStats]);

  const feedback = useMemo(
    () => (stats?.recentFeedback ?? []).filter((f) => filter === 'ALL' || f.referralSource === filter),
    [stats, filter],
  );

  if (authLoading) return <div className="min-h-screen" />;
  if (!isAdmin) return <LoginForm />;

  const maxDaily = Math.max(5, ...(stats?.dailyDownloads.map((d) => Number(d.count)) ?? [0]));

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-3 z-30 px-4 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full border border-neutral-200/80 bg-white/75 px-3 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/75 sm:px-5">
          <div className="flex items-center gap-2">
            <Link href="/" aria-label="Back to the site" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
            <Cpu className="h-4 w-4" aria-hidden />
            <h1 className="text-sm font-semibold">Control terminal</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-neutral-500 sm:inline">{user?.email}</span>
            <button type="button" onClick={fetchStats} disabled={loading} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-neutral-200 px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800">
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} aria-hidden /> Refresh
            </button>
            <button type="button" onClick={logout} aria-label="Sign out" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800">
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: 'Downloads', v: stats?.totalDownloads.toLocaleString(), i: <Download className="h-4 w-4" />, s: 'Clicks on download links' },
            { t: 'Feedback', v: stats?.totalFeedback.toLocaleString(), i: <MessageSquare className="h-4 w-4" />, s: 'Responses with e-mail' },
            { t: 'Average rating', v: stats ? `${stats.averageRating} / 5` : undefined, i: <Star className="h-4 w-4" />, s: 'All responses' },
            {
              t: 'Feedback per download',
              v: stats ? (stats.totalDownloads > 0 ? `${Math.round((stats.totalFeedback / stats.totalDownloads) * 100)}%` : '—') : undefined,
              i: <Share2 className="h-4 w-4" />,
              s: 'Responses / downloads',
            },
          ].map((k) => (
            <div key={k.t} className={card}>
              <div className="mb-2 flex items-center justify-between text-neutral-500">
                <span className="text-xs font-medium">{k.t}</span>
                {k.i}
              </div>
              <div className="text-3xl font-bold tracking-tight tabular-nums">{k.v ?? '…'}</div>
              <p className="mt-1 text-[11px] text-neutral-500">{k.s}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={`${card} lg:col-span-3`}>
            <div className="mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" aria-hidden />
              <h2 className="text-sm font-semibold">Downloads per day (last 14 days, UTC)</h2>
            </div>
            <div className="flex h-44 items-end justify-between border-b border-neutral-100 px-1 pt-6 dark:border-neutral-800">
              {stats?.dailyDownloads.map((d) => (
                <div key={d.date} className="group mx-0.5 flex h-full flex-1 flex-col items-center justify-end sm:mx-1">
                  <span className="mb-1 font-mono text-[10px] text-neutral-500">{Number(d.count) > 0 ? d.count : ''}</span>
                  <div style={{ height: `${Math.max((Number(d.count) / maxDaily) * 72, 3)}%` }} className="w-full max-w-[28px] rounded-t-md bg-neutral-900 dark:bg-white" />
                  <span className="mt-2 w-full truncate text-center font-mono text-[10px] text-neutral-400">{d.date.slice(8)}</span>
                </div>
              ))}
            </div>
          </div>
          <Bars
            title="Downloads by build"
            icon={<Monitor className="h-4 w-4" aria-hidden />}
            data={Object.entries(stats?.downloadsByPlatform ?? {}).map(([k, v]) => [label(k), Number(v)])}
            total={stats?.totalDownloads ?? 0}
          />
          <div className="lg:col-span-2">
            <Bars
              title="How players found us"
              icon={<Share2 className="h-4 w-4" aria-hidden />}
              data={Object.entries(stats?.referralBreakdown ?? {}).map(([k, v]) => [k, Number(v)])}
              total={stats?.totalFeedback ?? 0}
            />
          </div>
        </div>

        <div className={card}>
          <div className="mb-4 flex flex-col justify-between gap-4 border-b border-neutral-100 pb-4 dark:border-neutral-800 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" aria-hidden />
              <h2 className="text-sm font-semibold">Player feedback (latest 100)</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'Social Media', 'Friend/Word of Mouth', 'Streamer', 'Other'].map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`min-h-8 rounded-full px-3 text-[11px] transition ${
                    filter === f ? 'bg-neutral-900 font-medium text-white dark:bg-white dark:text-neutral-950' : 'border border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {feedback.length > 0 ? (
              feedback.map((fb) => (
                <div key={fb.id} className="space-y-1.5 py-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{fb.userName}</span>
                      <a href={`mailto:${fb.userEmail}`} className="text-[11px] text-neutral-500 underline-offset-2 hover:underline">{fb.userEmail}</a>
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">{fb.referralSource}</span>
                      {fb.platform && <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">{label(fb.platform)}</span>}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                      <span>{'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}</span>
                      <span>{new Date(fb.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-neutral-700 dark:text-neutral-300">{fb.reviewText}</p>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-neutral-500">No feedback yet</p>
            )}
          </div>
        </div>

        <div className={card}>
          <div className="mb-4 flex items-center gap-2">
            <Download className="h-4 w-4" aria-hidden />
            <h2 className="text-sm font-semibold">Latest downloads (50)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-100 text-[11px] text-neutral-400 dark:border-neutral-800">
                <tr>
                  <th className="pb-2.5 font-medium">Game</th>
                  <th className="pb-2.5 font-medium">Build</th>
                  <th className="pb-2.5 font-medium">Client IP</th>
                  <th className="pb-2.5 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {stats?.recentDownloads.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3">{d.gameSlug ?? '—'}</td>
                    <td className="py-3">{label(d.platform)}</td>
                    <td className="py-3 font-mono text-[11px]">{d.ipAddress}</td>
                    <td className="py-3 text-right text-[11px] text-neutral-500">{new Date(d.downloadedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
