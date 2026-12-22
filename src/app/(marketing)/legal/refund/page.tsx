import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Условия возврата — Cat Program City',
  description: 'Шаблон условий возврата оплаты за курс.',
};

export default function RefundPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <div
        role="note"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
      >
        Шаблон, заполнить перед запуском
      </div>

      <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">Условия возврата</h1>

      <div className="flex flex-col gap-4 text-base leading-7 text-stone-600">
        <p>
          Это техническая заглушка. Перед запуском замените её на условия возврата, согласованные
          с офертой и требованиями законодательства.
        </p>
        <p>Перед запуском заполните:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>срок, в течение которого можно запросить возврат;</li>
          <li>условия возврата: доступ к урокам, сданные задания, начало потока;</li>
          <li>порядок подачи заявления: [Email] / [Форма];</li>
          <li>срок рассмотрения заявления и способ возврата средств;</li>
          <li>какие суммы возвращаются и удерживаются;</li>
          <li>контакты поддержки: [Email], [Телефон].</li>
        </ul>
        <p>
          Не используйте этот текст как финальный документ без проверки юристом.
        </p>
      </div>
    </main>
  );
}
