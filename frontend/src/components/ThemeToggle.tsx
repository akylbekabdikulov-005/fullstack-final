'use client';

import { Moon, Sun } from 'lucide-react';

// The initial class is set by the inline script in layout.tsx (no flash);
// icons switch with CSS so server and client markup are identical.
export function ThemeToggle({ label }: { label: string }) {
  const toggle = () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {
      /* private mode: the choice just isn't remembered */
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
    >
      <Sun className="hidden h-[18px] w-[18px] dark:block" strokeWidth={1.75} aria-hidden />
      <Moon className="h-[18px] w-[18px] dark:hidden" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
