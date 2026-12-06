import { notFound } from 'next/navigation';

/** Any unknown URL under a locale shows the localized, branded not-found page. */
export default function CatchAll() {
  notFound();
}
