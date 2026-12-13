'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { messages, type Locale } from '@/i18n/messages';

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [selected, setSelected] = useState(locale);

  const change = (next: Locale) => {
    setSelected(next);
    document.cookie = `site_lang=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
    router.refresh();
  };

  return (
    <div role="group" aria-label={messages[selected].languageLabel} className="inline-flex rounded-xl border border-[#CCD2DE] bg-[#F5F7FA] p-0.5 dark:border-[#343A49] dark:bg-[#171A23]">
      {(['kk', 'ru', 'en'] as const).map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-label={option === 'kk' ? 'Қазақша' : option === 'ru' ? 'Русский' : 'English'}
          aria-pressed={selected === option}
          onClick={() => change(option)}
          className={`min-h-9 min-w-9 rounded-lg px-1 text-xs font-bold transition ${selected === option ? 'bg-[#C8102E] text-white' : 'text-[#42526A] hover:text-[#C8102E] dark:text-[#C7CBD5] dark:hover:text-white'}`}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
