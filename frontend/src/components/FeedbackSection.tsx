'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, Send, Star } from 'lucide-react';
import { api } from '@/lib/api';
import { messages, type Locale } from '@/i18n/messages';

const referralIds = ['Social Media', 'Friend/Word of Mouth', 'Streamer', 'Other'];
const platformIds = ['android', 'windows', 'macos', 'other'];

const input =
  'w-full rounded-2xl border border-neutral-300 bg-transparent px-4 py-3 text-base placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-neutral-700 dark:focus:border-white';

/** Public form: no sign-in, the player leaves an e-mail so we can reply. */
export function FeedbackSection({ locale }: { locale: Locale }) {
  const t = messages[locale].feedback;
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [referralSource, setReferralSource] = useState(referralIds[0]);
  const [platform, setPlatform] = useState('other');
  const [website, setWebsite] = useState(''); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return setError(t.emptyError);
    setIsSubmitting(true);
    setError(null);
    try {
      await api.feedback.submit({
        email: email.trim(),
        name: name.trim(),
        rating,
        reviewText: reviewText.trim(),
        referralSource,
        platform,
        website,
      });
      setSubmitted(true);
      setReviewText('');
    } catch {
      setError(t.sendError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="feedback" aria-labelledby="feedback-title" className="scroll-mt-20 border-t border-neutral-200 py-20 dark:border-neutral-800">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <h2 id="feedback-title" className="text-3xl font-semibold tracking-tight">
          {t.title}
        </h2>
        <p className="mt-2 text-neutral-600 dark:text-neutral-400">
          {t.intro}
        </p>

        {submitted ? (
          <div role="status" className="mt-8 rounded-3xl border border-neutral-200 p-8 text-center dark:border-neutral-800">
            <Check className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" aria-hidden />
            <p className="mt-3 text-lg font-medium">{t.thanks}</p>
            <button type="button" onClick={() => setSubmitted(false)} className="mt-4 min-h-11 text-sm underline underline-offset-4">
              {t.again}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-7">
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {error}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fb-email" className="mb-2 block text-sm font-semibold">{t.email}</label>
                <input id="fb-email" type="email" required maxLength={254} autoComplete="email" inputMode="email"
                  value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="you@example.com" />
              </div>
              <div>
                <label htmlFor="fb-name" className="mb-2 block text-sm font-semibold">
                  {t.name} <span className="font-normal text-neutral-500">{t.optional}</span>
                </label>
                <input id="fb-name" maxLength={80} autoComplete="nickname"
                  value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder={t.namePlaceholder} />
              </div>
            </div>

            {/* Honeypot: hidden from people and screen readers, bots fill it in. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="fb-website">Website</label>
              <input id="fb-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t.rating}</legend>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={t.ratingAria.replace('{n}', String(star))}
                    aria-pressed={star === rating}
                    className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <Star className={`h-7 w-7 ${star <= rating ? 'fill-accent text-accent' : 'text-neutral-300 dark:text-neutral-700'}`} strokeWidth={1.5} aria-hidden />
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t.platform}</legend>
              <div className="flex flex-wrap gap-2">
                {platformIds.map((id, i) => (
                  <label
                    key={id}
                    className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                      platform === id
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                        : 'border-neutral-300 hover:border-neutral-500 dark:border-neutral-700'
                    }`}
                  >
                    <input type="radio" name="platform" value={id} checked={platform === id} onChange={() => setPlatform(id)} className="sr-only" />
                    {t.platformOptions[i]}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t.referral}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {referralIds.map((id, i) => (
                  <label
                    key={id}
                    className={`flex min-h-14 cursor-pointer flex-col justify-center rounded-2xl border px-4 py-2 transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                      referralSource === id
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                        : 'border-neutral-300 hover:border-neutral-500 dark:border-neutral-700'
                    }`}
                  >
                    <input type="radio" name="referral" value={id} checked={referralSource === id} onChange={() => setReferralSource(id)} className="sr-only" />
                    <span className="text-sm font-medium">{t.referralOptions[i].label}</span>
                    <span className="text-xs opacity-75">{t.referralOptions[i].hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="reviewText" className="mb-2 block text-sm font-semibold">{t.message}</label>
              <textarea
                id="reviewText"
                rows={5}
                required
                maxLength={2000}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                className={`${input} p-4`}
                placeholder={t.messagePlaceholder}
              />
              <p className="mt-1 text-right text-xs text-neutral-600 dark:text-neutral-400">{reviewText.length} / 2000</p>
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              <Send className="h-4 w-4" aria-hidden />
              {isSubmitting ? t.sending : t.send}
            </button>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {t.privacy}
            </p>
          </form>
        )}

      </div>
    </section>
  );
}
