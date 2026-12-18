import Link from 'next/link';
import { Code2 } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
        <Code2 className="h-6 w-6" />
      </div>
      <h1 className="text-3xl font-bold">404 — Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-gray-400">
        The page or session you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        Back to Home
      </Link>
    </main>
  );
}
