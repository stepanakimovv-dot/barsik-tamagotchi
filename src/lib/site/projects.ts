import type { SpacePlanet } from '@/components/site/SpacePlanets';

export type Demo = {
  id: string;
  short: string;
  tag: string;
  title: string;
  description: string;
  href: string;
  color: string;
  accent: string;
};

export const DEMOS: Demo[] = [
  {
    id: 'tea',
    short: 'Чайная студия',
    tag: 'Сайт-визитка',
    title: 'Чайная студия «Тихий лист»',
    description:
      'Каталог сортов чая с фильтром, калькулятор чайной церемонии и запись на дегустацию.',
    href: '/projects/tea-studio.html',
    color: '#6FBF73',
    accent: '#F6E7A8',
  },
  {
    id: 'yoga',
    short: 'Студия йоги',
    tag: 'Расписание',
    title: 'Студия йоги «Дыхание»',
    description: 'Расписание занятий по дням, выбор направления и подбор абонемента.',
    href: '/projects/yoga-studio.html',
    color: '#9B8CE0',
    accent: '#E6D6FF',
  },
  {
    id: 'farm',
    short: 'Экоферма',
    tag: 'Магазин',
    title: 'Экоферма «Росток»',
    description: 'Каталог свежей зелени с поиском, фильтрами и корзиной заказа.',
    href: '/projects/eco-farm.html',
    color: '#E0A458',
    accent: '#FFE8B0',
  },
  {
    id: 'calc',
    short: 'Калькулятор',
    tag: 'Инструмент',
    title: 'Калькулятор стоимости сайта',
    description: 'Прикинь бюджет и сроки своего будущего сайта за пару кликов.',
    href: '/projects/calculator.html',
    color: '#4FA9D8',
    accent: '#BFE9FF',
  },
];

export const PLANETS: SpacePlanet[] = DEMOS.map(({ id, short, href, color, accent }) => ({
  id,
  name: short,
  href,
  color,
  accent,
}));
