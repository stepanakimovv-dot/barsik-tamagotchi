/**
 * Общая логика «Мастерской Теслы»: направления, передаточное число,
 * уровни головоломок и конструктора. Без DOM и React — пригодно для тестов.
 */

export type Direction = 'cw' | 'ccw';

export type Part = 'gear' | 'belt';

export type Gear = {
  id: string;
  x: number;
  y: number;
  radius: number;
  teeth: number;
  /** +1 — по часовой, -1 — против часовой (на экране). */
  spin: 1 | -1;
  speed: number;
  input?: boolean;
  output?: boolean;
};

export type Belt = {
  a: number;
  b: number;
};

export type MechanismConfig = {
  gears: Gear[];
  belts?: Belt[];
};

export type PuzzleLevel = {
  id: number;
  title: string;
  gears: Gear[];
  belts?: Belt[];
  question: string;
  answers: string[];
  correct: number;
  hint: string;
  explain: string;
};

export type BuilderLevel = {
  id: number;
  title: string;
  goal: Direction;
  gears?: number;
  hint: string;
  explain: string;
};

export type BuilderResult = 'ok' | 'wrong_direction' | 'wrong_gear_count';

export const BUILDER_SLOT_COUNT = 3;
export const BUILDER_SLOT_X = [-2.1, 0, 2.1] as const;
export const BUILDER_OUTPUT_X = 4.2;
export const BUILDER_GEAR_RADIUS = 1.3;
export const INITIAL_BUILDER_PARTS: readonly Part[] = ['gear', 'gear', 'gear'];

/** Направление меняется на противоположное. */
export function flipDirection(direction: Direction): Direction {
  return direction === 'cw' ? 'ccw' : 'cw';
}

/** Шестерня меняет направление, ремень сохраняет. */
export function directionAfterConnection(direction: Direction, connection: Part): Direction {
  return connection === 'gear' ? flipDirection(direction) : direction;
}

/** Направление после последовательности соединений. */
export function directionAfterChain(
  start: Direction,
  connections: readonly Part[]
): Direction {
  return connections.reduce(
    (current, connection) => directionAfterConnection(current, connection),
    start
  );
}

/** Направление последней шестерни в цепочке из count сцепленных шестерён. */
export function directionOfChain(count: number, start: Direction = 'cw'): Direction {
  if (count <= 1) return start;
  const connections: Part[] = Array.from({ length: count - 1 }, () => 'gear');
  return directionAfterChain(start, connections);
}

/** Передаточное отношение по радиусам: во сколько раз быстрее крутится ведомая. */
export function gearRatio(driverRadius: number, drivenRadius: number): number {
  if (driverRadius <= 0 || drivenRadius <= 0) return 0;
  return driverRadius / drivenRadius;
}

/** Передаточное отношение по числу зубьев. */
export function gearRatioByTeeth(driverTeeth: number, drivenTeeth: number): number {
  if (driverTeeth <= 0 || drivenTeeth <= 0) return 0;
  return driverTeeth / drivenTeeth;
}

/** Количество шестерён, крутящихся в заданную сторону. */
export function countGearsInDirection(
  gears: readonly Gear[],
  direction: Direction
): number {
  const targetSpin = direction === 'cw' ? 1 : -1;
  return gears.filter((gear) => gear.spin === targetSpin).length;
}

function directionToSpin(direction: Direction): 1 | -1 {
  return direction === 'cw' ? 1 : -1;
}

/** Направление выхода конструктора: мотор cw, каждый слот меняет/сохраняет. */
export function builderOutputDirection(parts: readonly Part[]): Direction {
  return directionAfterChain('cw', parts);
}

/** Число шестерён в слотах конструктора. */
export function countBuilderGears(parts: readonly Part[]): number {
  return parts.filter((part) => part === 'gear').length;
}

/**
 * Проверка ответа конструктора.
 * Сначала проверяется направление выхода, затем ограничение по числу шестерён.
 */
export function checkBuilderAnswer(
  level: BuilderLevel,
  parts: readonly Part[]
): BuilderResult {
  if (builderOutputDirection(parts) !== level.goal) return 'wrong_direction';
  if (level.gears !== undefined && countBuilderGears(parts) !== level.gears) {
    return 'wrong_gear_count';
  }
  return 'ok';
}

/**
 * Строит конфиг механизма для 3D-сцены: мотор → 3 детали → выход.
 * Ремень создаёт гладкий шкив и соединяет его с предыдущим элементом.
 */
export function buildBuilderMechanism(parts: readonly Part[]): MechanismConfig {
  const gears: Gear[] = [];
  const belts: Belt[] = [];

  gears.push({
    id: 'М',
    x: -4.2,
    y: 0,
    radius: BUILDER_GEAR_RADIUS,
    teeth: 14,
    spin: 1,
    speed: 1,
    input: true,
  });

  for (let i = 0; i < BUILDER_SLOT_COUNT; i++) {
    const part = parts[i] ?? 'gear';
    const isGear = part === 'gear';
    const slotIndex = gears.length;

    gears.push({
      id: String(i + 1),
      x: BUILDER_SLOT_X[i],
      y: 0,
      radius: BUILDER_GEAR_RADIUS,
      teeth: isGear ? 14 : 0,
      spin: 1,
      speed: 1,
    });

    if (!isGear) {
      belts.push({ a: slotIndex - 1, b: slotIndex });
    }
  }

  const outputSpin = directionToSpin(builderOutputDirection(parts));
  gears.forEach((gear, index) => {
    if (index === 0) return;
    const slotPart = parts[index - 1] ?? 'gear';
    const previousSpin = index === 1 ? 1 : gears[index - 1].spin;
    gear.spin =
      slotPart === 'gear'
        ? (previousSpin === 1 ? -1 : 1)
        : previousSpin;
  });

  gears.push({
    id: 'В',
    x: BUILDER_OUTPUT_X,
    y: 0,
    radius: BUILDER_GEAR_RADIUS,
    teeth: 14,
    spin: outputSpin,
    speed: 1,
    output: true,
  });

  return belts.length > 0 ? { gears, belts } : { gears };
}

export function makeGearChain(count: number): Gear[] {
  const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
  const radius = 1.45;
  const gears: Gear[] = [];

  for (let i = 0; i < count; i++) {
    gears.push({
      id: letters[i],
      x: (i - (count - 1) / 2) * (radius * 2 + 0.12),
      y: 0,
      radius,
      teeth: 14,
      spin: i % 2 === 0 ? 1 : -1,
      speed: 1,
      input: i === 0,
    });
  }

  return gears;
}

export const PUZZLE_LEVELS: readonly PuzzleLevel[] = [
  {
    id: 1,
    title: 'Первая передача',
    gears: makeGearChain(2),
    question: 'Шестерёнка А крутится по часовой. Куда крутится Б?',
    answers: ['По часовой', 'Против часовой'],
    correct: 1,
    hint: 'Соседние шестерни, сцепленные зубьями, всегда крутятся в разные стороны.',
    explain: 'Сцепленные шестерни вращаются в противоположные стороны.',
  },
  {
    id: 2,
    title: 'Три шестерёнки',
    gears: makeGearChain(3),
    question: 'А крутится по часовой. Куда крутится В?',
    answers: ['По часовой', 'Против часовой'],
    correct: 0,
    hint: 'Направление меняется на каждом сцеплении: А→Б→В — два перехода.',
    explain: 'Два сцепления возвращают направление: В крутится так же, как А.',
  },
  {
    id: 3,
    title: 'Длинная цепь',
    gears: makeGearChain(4),
    question: 'А крутится по часовой. Куда крутится Г?',
    answers: ['По часовой', 'Против часовой'],
    correct: 1,
    hint: 'Нечётное число шестерёнок — последняя крутится наоборот.',
    explain: 'Три сцепления — нечётное число, поэтому Г крутится против часовой.',
  },
  {
    id: 4,
    title: 'Ременная передача',
    gears: [
      { id: 'А', x: -2.4, y: 0, radius: 1.5, teeth: 0, spin: 1, speed: 1, input: true },
      { id: 'Б', x: 2.4, y: 0, radius: 1.5, teeth: 0, spin: 1, speed: 1 },
    ],
    belts: [{ a: 0, b: 1 }],
    question: 'А и Б соединены ремнём. А крутится по часовой. Куда крутится Б?',
    answers: ['По часовой', 'Против часовой'],
    correct: 0,
    hint: 'Открытый ремень сохраняет направление (в отличие от зубчатого зацепления).',
    explain: 'Открытый ремень передаёт вращение в ту же сторону.',
  },
  {
    id: 5,
    title: 'Передаточное число',
    gears: [
      { id: 'А', x: -2.4, y: 0, radius: 2.2, teeth: 20, spin: 1, speed: 1, input: true },
      { id: 'Б', x: 1.0, y: 0, radius: 1.1, teeth: 10, spin: -1, speed: 2 },
    ],
    question: 'Большая А делает один оборот. Сколько оборотов сделает маленькая Б?',
    answers: ['Один оборот', 'Два оборота', 'Пол-оборота'],
    correct: 1,
    hint: 'Меньшая шестерня вращается быстрее — во столько раз, во сколько она меньше.',
    explain: 'А вдвое больше Б (2:1), поэтому Б делает 2 оборота.',
  },
  {
    id: 6,
    title: 'Подсчёт',
    gears: makeGearChain(4),
    question: 'А крутится по часовой. Сколько шестерёнок (кроме А) крутятся против часовой?',
    answers: ['Одна', 'Две', 'Три'],
    correct: 1,
    hint: 'Пройди по цепи: Б (против), В (по), Г (против).',
    explain: 'Против часовой крутятся Б и Г — две шестерёнки.',
  },
];

export const BUILDER_LEVELS: readonly BuilderLevel[] = [
  {
    id: 1,
    title: 'Против часовой',
    goal: 'ccw',
    hint: 'Шестерня меняет направление, ремень сохраняет. С тремя шестернями выход крутится против часовой.',
    explain: 'Три шестерни дают три переключения направления — выход вращается против часовой.',
  },
  {
    id: 2,
    title: 'По часовой',
    goal: 'cw',
    hint: 'Нужно чётное число шестерён: например, две шестерни и один ремень.',
    explain: 'Две шестерни переключают направление дважды, поэтому выход крутится по часовой.',
  },
  {
    id: 3,
    title: 'Ровно 2 шестерни',
    goal: 'cw',
    gears: 2,
    hint: 'Нужно ровно 2 шестерни и 1 ремень. Шестерни переключат направление дважды.',
    explain: 'Две шестерни и один ремень дают вращение выхода по часовой стрелке.',
  },
  {
    id: 4,
    title: 'Ровно 1 шестерня',
    goal: 'ccw',
    gears: 1,
    hint: 'Оставь одну шестерню, а два других слота сделай ремнями.',
    explain: 'Одна шестерня меняет направление один раз — выход крутится против часовой.',
  },
  {
    id: 5,
    title: 'Только ремни',
    goal: 'cw',
    gears: 0,
    hint: 'Ремень сохраняет направление. Сделай все три слота ремнями.',
    explain: 'Три ремня не меняют направление: выход вращается так же, как мотор, — по часовой.',
  },
  {
    id: 6,
    title: 'Полная цепь',
    goal: 'ccw',
    gears: 3,
    hint: 'Нужны все три шестерни — каждая переключает направление.',
    explain: 'Три шестерни меняют направление трижды — выход крутится против часовой.',
  },
];
