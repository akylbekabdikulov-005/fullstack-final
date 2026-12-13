import 'server-only';
import { cookies } from 'next/headers';
import { isLocale, type Locale } from './messages';

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get('site_lang')?.value;
  return isLocale(value) ? value : 'kk';
}
