export type SectionKey = 'projects' | 'programming' | 'blog' | 'travel' | 'support';

export interface SiteSection {
  key: SectionKey;
  href: string;
  title: string;
  description: string;
  emoji: string;
  accent: string;
  /** Особая подпись-кнопка карточки. Если задана — рисуем золотую кнопку «портал». */
  cta?: string;
}

/**
 * Единый источник разделов публичного сайта.
 * Порядок задаёт и навигацию, и циклический prev/next:
 * projects -> programming -> blog -> travel -> support -> projects.
 */
export const SECTIONS: readonly SiteSection[] = [
  {
    key: 'projects',
    href: '/projects',
    title: 'Наши миры',
    description: 'Веб-разработка Пятнышка и Звёздочки: живые сайты и инструменты.',
    emoji: '🪐',
    accent: '#2E7FA8',
    cta: 'Открыть портал',
  },
  {
    key: 'programming',
    href: '/programming',
    title: 'Программирование',
    description: 'Понятные уроки, практика и проекты для новичков.',
    emoji: '💻',
    accent: '#B8860B',
  },
  {
    key: 'blog',
    href: '/blog',
    title: 'Блог',
    description: 'Заметки о коде, обучении и жизни проекта.',
    emoji: '✍️',
    accent: '#C9A227',
  },
  {
    key: 'travel',
    href: '/travel',
    title: 'Путешествия',
    description: 'Города, маршруты и вдохновение.',
    emoji: '✈️',
    accent: '#8C6A1F',
  },
  {
    key: 'support',
    href: '/support',
    title: 'Поддержать',
    description: 'Донаты и информация о том, как поддержать проект.',
    emoji: '💛',
    accent: '#A67C00',
  },
];

/** Соседние разделы по кругу: для первого prev — последний, для последнего next — первый. */
export function getPrevNextSection(key: SectionKey): {
  prev: SiteSection;
  next: SiteSection;
} {
  const index = SECTIONS.findIndex((section) => section.key === key);
  const safeIndex = index === -1 ? 0 : index;
  const prevIndex = (safeIndex - 1 + SECTIONS.length) % SECTIONS.length;
  const nextIndex = (safeIndex + 1) % SECTIONS.length;

  return {
    prev: SECTIONS[prevIndex],
    next: SECTIONS[nextIndex],
  };
}
