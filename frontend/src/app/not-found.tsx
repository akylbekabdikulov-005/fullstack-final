import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-32 text-center sm:px-6">
      <p className="text-6xl font-semibold tracking-tight text-neutral-300 dark:text-neutral-700">404</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-neutral-600 dark:text-neutral-400">The page you are looking for does not exist or has moved.</p>
      <Link href="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to the game
      </Link>
    </section>
  );
}
