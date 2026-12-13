'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LogOut, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitcher } from './LanguageSwitcher';
import { messages, type Locale } from '@/i18n/messages';

export function SiteHeader({ title, locale }: { title: string; locale: Locale }) {
  const pathname = usePathname();
  const { isAdmin, logout } = useAuth();
  const nav = messages[locale].nav;
  const sections = [
    { href: '/#features', label: nav.features }, { href: '/#download', label: nav.download },
    { href: '/#updates', label: nav.updates }, { href: '/#about', label: nav.about },
    { href: '/#video', label: nav.video }, { href: '/#screenshots', label: nav.gallery },
    { href: '/#feedback', label: nav.contact },
  ];

  // The admin terminal has its own header.
  if (pathname.startsWith('/portal-control')) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#CCD2DE]/80 bg-white/90 backdrop-blur-lg dark:border-[#292D38] dark:bg-[#0D1018]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-2 sm:gap-3 sm:px-6">
        <Link href="/" className="flex h-12 w-20 shrink-0 items-center justify-center sm:h-14 sm:w-28" aria-label={title}>
          <Image src="/narxoz-logo.webp" alt={title} width={100} height={60} priority className="h-full w-full object-contain" />
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} className="hidden min-h-11 items-center rounded-full px-2 text-sm text-[#42526A] hover:bg-[#EEF1F6] hover:text-[#C8102E] dark:text-[#C7CBD5] dark:hover:bg-[#202635] dark:hover:text-white 2xl:inline-flex">
              {s.label}
            </Link>
          ))}
          <Link href="/#download" className="btn-primary !min-h-10 !px-3 2xl:hidden">
            {nav.download}
          </Link>
          {isAdmin && (
            <>
              <Link href="/portal-control" className="btn-ghost !min-h-10 !px-4">
                <Shield className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Admin</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
              >
                <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
              </button>
            </>
          )}
          <LanguageSwitcher locale={locale} />
          <span className="hidden sm:inline-flex"><ThemeToggle label={messages[locale].themeLabel} /></span>
        </nav>
      </div>
    </header>
  );
}
