import { notFound } from 'next/navigation';

export default function AdminRouteTrap() {
  // Security Strategy: Default /admin route triggers a strict 404 Not Found response
  notFound();
}

