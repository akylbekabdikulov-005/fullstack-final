import { messages, type Locale } from '@/i18n/messages';

export function SiteFooter({ studioName, locale }: { studioName: string; locale: Locale }) {
  return (
    <footer className="border-t border-[#CCD2DE] bg-[#F5F7FA] py-10 text-sm text-[#42526A] dark:border-[#292D38] dark:bg-[#111621] dark:text-[#C7CBD5]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
        <span>
          © {new Date().getFullYear()} {studioName}
        </span>
        <span>{messages[locale].footer}</span>
      </div>
    </footer>
  );
}
