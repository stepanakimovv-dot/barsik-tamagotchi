import Link from 'next/link';

export default function CancelPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-red-600 sm:text-5xl">
        Оплата отменена
      </h1>
      <p className="text-lg text-gray-600">Вы можете попробовать снова</p>
      <Link
        href="/"
        className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80"
      >
        На главную
      </Link>
    </main>
  );
}
