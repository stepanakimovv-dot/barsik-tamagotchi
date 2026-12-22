import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Политика обработки персональных данных — Cat Program City',
  description: 'Шаблон политики обработки персональных данных.',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <div
        role="note"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
      >
        Шаблон, заполнить перед запуском
      </div>

      <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
        Политика обработки персональных данных
      </h1>

      <div className="flex flex-col gap-4 text-base leading-7 text-stone-600">
        <p>
          Это техническая заглушка. Перед запуском замените её на политику, соответствующую
          требованиям законодательства о персональных данных.
        </p>
        <p>Перед запуском заполните:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>оператор: [Наименование], ИНН [ИНН], адрес [Адрес], email [Email];</li>
          <li>перечень обрабатываемых данных: email, имя, UTM-метки, дата согласия;</li>
          <li>цели обработки: отправка лид-магнита, коммуникация по курсу, аналитика воронки;</li>
          <li>правовые основания и срок хранения;</li>
          <li>порядок отзыва согласия и удаления данных;</li>
          <li>передача данных третьим лицам и хранение на территории РФ;</li>
          <li>права субъекта персональных данных и контакты для обращений.</li>
        </ul>
        <p>
          Не используйте этот текст как финальный документ без проверки юристом.
        </p>
      </div>
    </main>
  );
}
