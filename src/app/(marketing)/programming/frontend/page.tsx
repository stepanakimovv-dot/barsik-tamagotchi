import type { Metadata } from 'next';
import Link from 'next/link';
import { Emblem } from '@/components/site/Emblem';

export const metadata: Metadata = {
  title: 'Кот-фронтендер — курс frontend для новичков — Cat Program City',
  description:
    'Онлайн-курс «Кот-фронтендер»: 6 недель, 18 уроков, 6 домашних заданий и финальный проект. HTML, CSS, JavaScript и DOM с нуля — для взрослых новичков.',
};

type CourseModule = {
  number: number;
  title: string;
  subtitle: string;
  result: string;
  homework: string;
};

const MODULES: readonly CourseModule[] = [
  {
    number: 1,
    title: 'HTML: скелет сайта',
    subtitle: 'Структура страницы, теги, семантика, формы',
    result: 'Свёрстанная страница с галереей',
    homework: 'Сверстать страницу галереи',
  },
  {
    number: 2,
    title: 'CSS: стиль и адаптивность',
    subtitle: 'Flexbox, Grid, отступы, цвета, медиазапросы',
    result: 'Адаптивная вёрстка на телефоне и десктопе',
    homework: 'Сделать адаптивность',
  },
  {
    number: 3,
    title: 'JavaScript: логика',
    subtitle: 'Переменные, функции, условия, массивы, объекты',
    result: 'Работающие кнопки и счётчики',
    homework: 'Кнопки и счётчики',
  },
  {
    number: 4,
    title: 'DOM и события',
    subtitle: 'Поиск элементов, клики, классы, localStorage',
    result: 'Интерактивная галерея котиков',
    homework: 'Интерактивная галерея',
  },
  {
    number: 5,
    title: 'Проект: галерея котиков',
    subtitle: 'Сборка, рефакторинг, отладка',
    result: 'Первый законченный проект',
    homework: 'Собрать галерею котиков',
  },
  {
    number: 6,
    title: 'Финал: мини-тамагочи',
    subtitle: 'Состояния, анимации, сохранение, защита проекта',
    result: 'Проект в портфолио и разбор',
    homework: 'Мини-тамагочи и защита',
  },
];

const RESULTS = [
  'Свёрстаешь адаптивную страницу, которая нормально выглядит на телефоне.',
  'Поймёшь основы JavaScript: переменные, функции, события, DOM.',
  'Сделаешь интерактивную галерею котиков.',
  'Добавишь мини-тамагочи: кнопки, состояния, сохранение прогресса.',
  'Соберёшь первый законченный проект в портфолио.',
  'Поймёшь, что учить дальше: React, TypeScript или backend.',
];

const PAINS = [
  'Смотришь курсы, но не понимаешь, с чего начать.',
  'Начинаешь HTML и бросаешь на CSS.',
  'Учишь теорию, но в портфолио нет ни одного проекта.',
  'Думаешь, что программирование — это сложно и «не для тебя».',
  'Нужен понятный маршрут и человек, который проверит результат.',
];

const FORMAT_ITEMS = [
  '18 коротких уроков по 15–25 минут.',
  '6 недель, новый модуль каждую неделю.',
  '6 домашних заданий с дедлайнами.',
  'Живой Q&A раз в неделю.',
  'Чат потока в Telegram.',
  'Доступ к материалам 6 месяцев.',
  'Финальный проект с разбором.',
];

const FIT_YES = [
  'Ты взрослый новичок и хочешь попробовать frontend.',
  'Тебе нужен проект в портфолио, а не только сертификат.',
  'Готов уделять 5–7 часов в неделю.',
  'Нравится учиться на практике и с обратной связью.',
];

const FIT_NO = [
  'Ищешь «курс на 2 часа без домашних заданий».',
  'Не готов писать код руками.',
  'Нужна гарантия трудоустройства — её нет.',
  'Уже уверенно работаешь с JavaScript и DOM.',
];

type Tariff = {
  name: string;
  price: string;
  description: string;
  featured?: boolean;
  features: readonly string[];
};

const TARIFFS: readonly Tariff[] = [
  {
    name: 'Сам',
    price: '19 900 ₽',
    description: 'Для тех, кто учится самостоятельно.',
    features: [
      '18 уроков',
      'Шаблоны и материалы',
      'Чат потока в Telegram',
      'Доступ к материалам 6 месяцев',
    ],
  },
  {
    name: 'С проверкой',
    price: '29 900 ₽',
    description: 'Самый популярный: с обратной связью по работам.',
    featured: true,
    features: [
      'Всё из тарифа «Сам»',
      'Проверка 6 домашних заданий',
      'Разбор финального проекта',
      'Сертификат после сдачи проекта',
    ],
  },
  {
    name: 'С ментором',
    price: '49 900 ₽',
    description: 'Максимум личной обратной связи.',
    features: [
      'Всё из тарифа «С проверкой»',
      '4 личные консультации',
      'Приоритетная обратная связь',
      'Разбор портфолио',
    ],
  },
];

const FAQ = [
  {
    question: 'Нужен ли опыт в программировании?',
    answer:
      'Нет. Курс рассчитан на взрослых новичков, которые ещё не писали код. Начать можно с бесплатного мини-курса на странице /free.',
  },
  {
    question: 'Сколько времени нужно в неделю?',
    answer:
      'Около 5–7 часов: уроки, практика и домашнее задание. Если готов заниматься больше — можно пройти быстрее.',
  },
  {
    question: 'Что если я пропущу неделю?',
    answer:
      'Материалы остаются доступными 6 месяцев, поэтому можно догнать. Но дедлайны помогают не растягивать курс на год.',
  },
  {
    question: 'Нужен ли мощный компьютер?',
    answer:
      'Нет. Достаточно браузера и любого текстового редактора. Подскажем, что установить.',
  },
  {
    question: 'Будет ли сертификат?',
    answer:
      'Да, в тарифах «С проверкой» и «С ментором», после сдачи финального проекта.',
  },
  {
    question: 'Чем бесплатный мини-курс отличается от основного?',
    answer:
      'Бесплатный мини-курс — это 3 коротких урока, чтобы сделать интерактивного котика за 30 минут и попробовать формат. Основной курс «Кот-фронтендер» — 6 недель, 18 уроков, домашние задания и финальный проект в портфолио.',
  },
];

export default function FrontendCoursePage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[36rem] bg-[radial-gradient(circle_at_50%_0%,_rgba(212,167,44,0.16),_transparent_60%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-[28rem] h-[28rem] w-[28rem] bg-[radial-gradient(circle,_rgba(116,201,255,0.18),_transparent_65%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col gap-20 px-6 py-14">
        <header className="flex flex-col items-center gap-6 text-center">
          <Emblem size={56} className="drop-shadow-[0_0_20px_rgba(212,167,44,0.35)]" />
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-gold-700">
            Онлайн-курс для новичков · 6 недель · 18 уроков
          </p>
          <h1 className="max-w-3xl font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
            Кот-фронтендер: с нуля до первого интерактивного сайта
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-stone-600">
            Шесть модулей по три урока, шесть домашних заданий и живая обратная связь. В конце — работающий
            интерактивный сайт с галереей котиков и мини-тамагочи, а не папка с теорией.
          </p>
          <div className="flex flex-col items-center gap-3">
            <Link
              href="/free"
              className="rounded-full bg-gold-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-gold-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
            >
              Начать бесплатно — мини-курс
            </Link>
            <p className="text-sm text-stone-500">
              Первый шаг бесплатный: 3 урока, котик на JavaScript за 30 минут.
            </p>
          </div>
        </header>

        <section className="flex flex-col gap-6" aria-labelledby="familiar-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Знакомо?</p>
            <h2 id="familiar-heading" className="font-display text-3xl font-semibold text-stone-900">
              Начать хочется, но непонятно с чего
            </h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PAINS.map((pain) => (
              <li
                key={pain}
                className="rounded-2xl border border-gold-200 bg-white/80 p-5 text-stone-700 shadow-sm"
              >
                {pain}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="results-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">
              Через 6 недель
            </p>
            <h2 id="results-heading" className="font-display text-3xl font-semibold text-stone-900">
              Что ты сделаешь
            </h2>
          </div>
          <ol className="grid gap-4 md:grid-cols-2">
            {RESULTS.map((result, index) => (
              <li
                key={result}
                className="flex items-start gap-4 rounded-2xl border border-gold-200 bg-white p-5 text-stone-700 shadow-sm"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-100 text-sm font-bold text-gold-700">
                  {index + 1}
                </span>
                <span className="leading-7">{result}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="program-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Программа</p>
            <h2 id="program-heading" className="font-display text-3xl font-semibold text-stone-900">
              6 модулей × 3 урока
            </h2>
            <p className="max-w-2xl text-base leading-7 text-stone-600">
              Новый модуль каждую неделю. Каждый урок — 15–25 минут, после каждого модуля — домашнее задание.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {MODULES.map((module) => (
              <article
                key={module.number}
                className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-white p-6 shadow-sm"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                  Модуль {module.number}
                </span>
                <h3 className="font-display text-xl font-semibold text-stone-900">{module.title}</h3>
                <p className="text-sm leading-6 text-stone-600">{module.subtitle}</p>
                <dl className="mt-1 flex flex-col gap-2 border-t border-gold-100 pt-3 text-sm text-stone-700">
                  <div>
                    <dt className="font-semibold text-stone-900">Результат: </dt>
                    <dd className="inline">{module.result}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-stone-900">ДЗ: </dt>
                    <dd className="inline">{module.homework}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section
          className="grid gap-6 rounded-3xl border border-gold-200 bg-white/80 p-6 shadow-sm md:grid-cols-[1fr_1.2fr] md:p-8"
          aria-labelledby="format-heading"
        >
          <div className="flex flex-col gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Формат</p>
            <h2 id="format-heading" className="font-display text-3xl font-semibold text-stone-900">
              Как проходит обучение
            </h2>
            <p className="text-base leading-7 text-stone-600">
              Короткие уроки, практика сразу после теории и понятные дедлайны — чтобы курс не растянулся на
              год.
            </p>
            <p className="text-sm leading-6 text-stone-500">
              Бюджет времени — 5–7 часов в неделю. Нужен только браузер и любой текстовый редактор.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {FORMAT_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-6 text-stone-700">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="fit-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Кому подойдёт</p>
            <h2 id="fit-heading" className="font-display text-3xl font-semibold text-stone-900">
              Честно о том, для кого этот курс
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-xl font-semibold text-stone-900">Подойдёт, если</h3>
              <ul className="flex flex-col gap-3 text-sm leading-6 text-stone-700">
                {FIT_YES.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-xl font-semibold text-stone-900">Не подойдёт, если</h3>
              <ul className="flex flex-col gap-3 text-sm leading-6 text-stone-700">
                {FIT_NO.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="tariffs-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Тарифы</p>
            <h2 id="tariffs-heading" className="font-display text-3xl font-semibold text-stone-900">
              Три уровня участия
            </h2>
            <p className="max-w-2xl text-base leading-7 text-stone-600">
              Стоимость курса на этапе запуска. Сначала можно бесплатно попробовать мини-курс — чтобы понять,
              подходит ли тебе формат.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {TARIFFS.map((tariff) => (
              <article
                key={tariff.name}
                className={`flex flex-col gap-4 rounded-2xl border p-6 shadow-sm ${
                  tariff.featured
                    ? 'border-gold-500 bg-gold-50 ring-1 ring-gold-300'
                    : 'border-gold-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-2xl font-semibold text-stone-900">{tariff.name}</h3>
                  {tariff.featured && (
                    <span className="shrink-0 rounded-full bg-gold-600 px-3 py-1 text-xs font-semibold text-white">
                      Популярный
                    </span>
                  )}
                </div>
                <p className="font-display text-3xl font-bold text-stone-900">{tariff.price}</p>
                <p className="text-sm leading-6 text-stone-600">{tariff.description}</p>
                <ul className="flex flex-1 flex-col gap-2 text-sm leading-6 text-stone-700">
                  {tariff.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/free"
                  className={`rounded-xl px-5 py-3 text-center text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 ${
                    tariff.featured
                      ? 'bg-gold-600 text-white hover:bg-gold-700'
                      : 'border border-gold-300 bg-white text-gold-700 hover:bg-gold-100'
                  }`}
                >
                  Начать с бесплатного урока
                </Link>
              </article>
            ))}
          </div>
          <p className="text-sm leading-6 text-stone-500">
            Тарифы указаны для ознакомления. Первый шаг — бесплатный мини-курс на странице{' '}
            <Link href="/free" className="font-medium text-gold-700 underline">
              /free
            </Link>
            . Никаких гарантий трудоустройства или зарплаты курс не обещает.
          </p>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="faq-heading">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">FAQ</p>
            <h2 id="faq-heading" className="font-display text-3xl font-semibold text-stone-900">
              Частые вопросы
            </h2>
          </div>
          <div className="flex flex-col divide-y divide-gold-200 rounded-2xl border border-gold-200 bg-white shadow-sm">
            {FAQ.map((item) => (
              <details key={item.question} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-stone-900 [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <span
                    className="text-lg leading-none text-gold-600 transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-stone-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          className="flex flex-col items-center gap-5 rounded-3xl border border-gold-300 bg-gradient-to-b from-gold-50 to-white px-6 py-12 text-center shadow-sm"
          aria-labelledby="final-cta-heading"
        >
          <Emblem size={48} />
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Первый шаг</p>
          <h2 id="final-cta-heading" className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
            Начни с бесплатного мини-курса
          </h2>
          <p className="max-w-2xl text-base leading-7 text-stone-600">
            Сделай первого интерактивного котика за 30 минут и пойми, подходит ли тебе frontend. Три коротких
            урока — бесплатно, опыт в программировании не нужен.
          </p>
          <Link
            href="/free"
            className="rounded-full bg-gold-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-gold-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
          >
            Получить бесплатный мини-курс
          </Link>
        </section>

        <p className="text-center text-sm text-stone-600">
          <Link
            href="/programming"
            className="font-semibold text-gold-700 underline decoration-gold-400 underline-offset-4 transition-colors hover:text-gold-600"
          >
            ← Вернуться в раздел «Программирование»
          </Link>
        </p>
      </div>
    </main>
  );
}
