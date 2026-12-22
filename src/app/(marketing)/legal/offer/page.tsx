import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Публичная оферта — Cat Program City',
  description: 'Шаблон публичной оферты на оказание информационно-консультационных услуг.',
};

export default function OfferPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <div
        role="note"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
      >
        Шаблон, заполнить перед запуском
      </div>

      <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
        Публичная оферта на оказание информационно-консультационных услуг
      </h1>

      <div className="flex flex-col gap-4 text-base leading-7 text-stone-600">
        <p>
          Это техническая заглушка. Перед запуском курса замените её на юридически выверенную
          оферту.
        </p>
        <p>Перед запуском заполните:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>наименование исполнителя: [Наименование], ИНН [ИНН], ОГРН/ОГРНИП [ОГРН/ОГРНИП];</li>
          <li>адрес и контакты: [Адрес], [Email], [Телефон];</li>
          <li>предмет договора и состав услуг;</li>
          <li>стоимость, порядок и сроки оплаты;</li>
          <li>сроки и порядок оказания услуг;</li>
          <li>порядок изменения, расторжения и возврата;</li>
          <li>ответственность сторон и порядок разрешения споров.</li>
        </ul>
        <p>
          Не используйте этот текст как финальный документ без проверки юристом.
        </p>
      </div>
    </main>
  );
}
