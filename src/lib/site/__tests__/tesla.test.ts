import { describe, expect, it } from 'vitest';
import {
  BUILDER_LEVELS,
  BUILDER_SLOT_COUNT,
  INITIAL_BUILDER_PARTS,
  PUZZLE_LEVELS,
  buildBuilderMechanism,
  builderOutputDirection,
  checkBuilderAnswer,
  countBuilderGears,
  countGearsInDirection,
  directionAfterChain,
  directionAfterConnection,
  directionOfChain,
  flipDirection,
  gearRatio,
  gearRatioByTeeth,
  makeGearChain,
  type BuilderLevel,
  type Direction,
  type Part,
} from '../tesla';

describe('flipDirection', () => {
  it('меняет направление на противоположное', () => {
    expect(flipDirection('cw')).toBe('ccw');
    expect(flipDirection('ccw')).toBe('cw');
  });
});

describe('directionAfterConnection', () => {
  it('шестерня меняет направление, ремень сохраняет', () => {
    expect(directionAfterConnection('cw', 'gear')).toBe('ccw');
    expect(directionAfterConnection('ccw', 'gear')).toBe('cw');
    expect(directionAfterConnection('cw', 'belt')).toBe('cw');
    expect(directionAfterConnection('ccw', 'belt')).toBe('ccw');
  });
});

describe('directionAfterChain', () => {
  it('пустая цепочка сохраняет начальное направление', () => {
    expect(directionAfterChain('cw', [])).toBe('cw');
    expect(directionAfterChain('ccw', [])).toBe('ccw');
  });

  it.each<[Direction, Part[], Direction]>([
    ['cw', ['gear'], 'ccw'],
    ['cw', ['gear', 'gear'], 'cw'],
    ['cw', ['gear', 'gear', 'gear'], 'ccw'],
    ['cw', ['belt'], 'cw'],
    ['cw', ['belt', 'gear'], 'ccw'],
    ['cw', ['gear', 'belt'], 'ccw'],
    ['ccw', ['gear', 'belt', 'gear'], 'ccw'],
  ])('start=%s, цепочка=%j → %s', (start, parts, expected) => {
    expect(directionAfterChain(start, parts)).toBe(expected);
  });
});

describe('directionOfChain', () => {
  it('даёт направление последней шестерни в сцепленной цепочке', () => {
    expect(directionOfChain(1, 'cw')).toBe('cw');
    expect(directionOfChain(2, 'cw')).toBe('ccw');
    expect(directionOfChain(3, 'cw')).toBe('cw');
    expect(directionOfChain(4, 'cw')).toBe('ccw');
    expect(directionOfChain(2, 'ccw')).toBe('cw');
  });

  it('совпадает с уровнями головоломок', () => {
    expect(directionOfChain(2, 'cw')).toBe('ccw');
    expect(directionOfChain(3, 'cw')).toBe('cw');
    expect(directionOfChain(4, 'cw')).toBe('ccw');
  });
});

describe('gearRatio / gearRatioByTeeth', () => {
  it('считает отношение по радиусам', () => {
    expect(gearRatio(2.2, 1.1)).toBe(2);
    expect(gearRatio(1.5, 1.5)).toBe(1);
    expect(gearRatio(1.1, 2.2)).toBe(0.5);
  });

  it('считает отношение по зубьям', () => {
    expect(gearRatioByTeeth(20, 10)).toBe(2);
    expect(gearRatioByTeeth(10, 20)).toBe(0.5);
    expect(gearRatioByTeeth(14, 14)).toBe(1);
  });

  it('возвращает 0 при некорректных входных данных', () => {
    expect(gearRatio(0, 1)).toBe(0);
    expect(gearRatio(1, -1)).toBe(0);
    expect(gearRatioByTeeth(0, 10)).toBe(0);
  });
});

describe('countGearsInDirection', () => {
  it('считает шестерни по направлению в цепи из 4', () => {
    const gears = makeGearChain(4);
    expect(countGearsInDirection(gears, 'cw')).toBe(2);
    expect(countGearsInDirection(gears, 'ccw')).toBe(2);
  });

  it('для пары из 2 шестерён направления распределены по одной', () => {
    const gears = makeGearChain(2);
    expect(countGearsInDirection(gears, 'cw')).toBe(1);
    expect(countGearsInDirection(gears, 'ccw')).toBe(1);
  });
});

describe('builderOutputDirection и countBuilderGears', () => {
  it.each<[Part[], Direction, number]>([
    [[], 'cw', 0],
    [['belt'], 'cw', 0],
    [['gear'], 'ccw', 1],
    [['gear', 'gear'], 'cw', 2],
    [['gear', 'gear', 'gear'], 'ccw', 3],
    [['belt', 'belt', 'belt'], 'cw', 0],
    [['gear', 'belt', 'gear'], 'cw', 2],
    [['belt', 'gear', 'gear'], 'cw', 2],
    [['gear', 'gear', 'belt'], 'cw', 2],
    [['belt', 'gear', 'belt'], 'ccw', 1],
  ])('parts=%j → направление %s, шестерён %i', (parts, direction, gears) => {
    expect(builderOutputDirection(parts)).toBe(direction);
    expect(countBuilderGears(parts)).toBe(gears);
  });

  it('стартовая раскладка — три шестерни', () => {
    expect(INITIAL_BUILDER_PARTS).toEqual(['gear', 'gear', 'gear']);
    expect(BUILDER_SLOT_COUNT).toBe(3);
  });
});

describe('checkBuilderAnswer', () => {
  const level = (overrides: Partial<BuilderLevel>): BuilderLevel => ({
    id: 1,
    title: 'Тест',
    goal: 'cw',
    hint: 'hint',
    explain: 'explain',
    ...overrides,
  });

  it('ok без ограничения по количеству', () => {
    expect(checkBuilderAnswer(level({ goal: 'ccw' }), ['gear'])).toBe('ok');
    expect(checkBuilderAnswer(level({ goal: 'cw' }), ['gear', 'gear'])).toBe('ok');
  });

  it('ok при совпавшем количестве шестерён', () => {
    expect(checkBuilderAnswer(level({ goal: 'cw', gears: 2 }), ['gear', 'belt', 'gear'])).toBe(
      'ok'
    );
    expect(checkBuilderAnswer(level({ goal: 'ccw', gears: 1 }), ['belt', 'gear', 'belt'])).toBe(
      'ok'
    );
  });

  it('wrong_direction при неверном направлении', () => {
    expect(checkBuilderAnswer(level({ goal: 'cw' }), ['gear'])).toBe('wrong_direction');
    expect(checkBuilderAnswer(level({ goal: 'ccw' }), ['gear', 'gear'])).toBe('wrong_direction');
  });

  it('wrong_gear_count при верном направлении и неверном количестве', () => {
    expect(checkBuilderAnswer(level({ goal: 'cw', gears: 2 }), ['belt', 'belt', 'belt'])).toBe(
      'wrong_gear_count'
    );
    expect(checkBuilderAnswer(level({ goal: 'cw', gears: 2 }), ['belt', 'belt'])).toBe(
      'wrong_gear_count'
    );
  });

  it('приоритет ошибок: при обоих нарушениях возвращается wrong_direction', () => {
    expect(checkBuilderAnswer(level({ goal: 'cw', gears: 2 }), ['gear', 'gear', 'gear'])).toBe(
      'wrong_direction'
    );
    expect(checkBuilderAnswer(level({ goal: 'ccw', gears: 0 }), ['gear', 'gear'])).toBe(
      'wrong_direction'
    );
  });
});

describe('buildBuilderMechanism', () => {
  it('строит мотор, три слота и выход', () => {
    const config = buildBuilderMechanism(['gear', 'gear', 'gear']);
    expect(config.gears).toHaveLength(5);
    expect(config.gears.map((g) => g.id)).toEqual(['М', '1', '2', '3', 'В']);
    expect(config.gears[0]).toMatchObject({ x: -4.2, teeth: 14, input: true, spin: 1 });
    expect(config.gears[4]).toMatchObject({ x: 4.2, teeth: 14, output: true, spin: -1 });
    expect(config.belts).toBeUndefined();
  });

  it('ремень создаёт гладкий шкив и соединение с предыдущим элементом', () => {
    const config = buildBuilderMechanism(['belt', 'gear', 'belt']);
    expect(config.gears).toHaveLength(5);
    expect(config.gears.map((g) => g.teeth)).toEqual([14, 0, 14, 0, 14]);
    expect(config.belts).toEqual([
      { a: 0, b: 1 },
      { a: 2, b: 3 },
    ]);
  });

  it('сохраняет направление мотор → слоты → выход как в builderOutputDirection', () => {
    const cases: Part[][] = [
      ['gear', 'gear', 'gear'],
      ['belt', 'belt', 'belt'],
      ['gear', 'belt', 'gear'],
      ['belt', 'gear', 'belt'],
    ];

    for (const parts of cases) {
      const config = buildBuilderMechanism(parts);
      const expected = builderOutputDirection(parts);
      const lastGear = config.gears[config.gears.length - 1];
      expect(lastGear.spin).toBe(expected === 'cw' ? 1 : -1);

      const slotSpins = config.gears.slice(1, 4).map((g) => g.spin);
      const expectedSpin = expected === 'cw' ? 1 : -1;
      expect(slotSpins[slotSpins.length - 1]).toBe(expectedSpin);
    }
  });
});

describe('данные уровней', () => {
  it('в головоломках 6 уровней с корректными индексами ответов', () => {
    expect(PUZZLE_LEVELS).toHaveLength(6);
    for (const level of PUZZLE_LEVELS) {
      expect(level.correct).toBeGreaterThanOrEqual(0);
      expect(level.correct).toBeLessThan(level.answers.length);
      expect(level.hint.length).toBeGreaterThan(0);
      expect(level.explain.length).toBeGreaterThan(0);
    }
  });

  it('в конструкторе 6 уровней с подсказками и объяснениями', () => {
    expect(BUILDER_LEVELS).toHaveLength(6);
    for (const level of BUILDER_LEVELS) {
      expect(level.hint.length).toBeGreaterThan(0);
      expect(level.explain.length).toBeGreaterThan(0);
      if (level.gears !== undefined) {
        expect(level.gears).toBeGreaterThanOrEqual(0);
        expect(level.gears).toBeLessThanOrEqual(BUILDER_SLOT_COUNT);
      }
    }
  });

  it('каждый уровень конструктора имеет решение', () => {
    const allParts: Part[][] = [];
    for (let i = 0; i < 2 ** BUILDER_SLOT_COUNT; i++) {
      allParts.push(
        Array.from({ length: BUILDER_SLOT_COUNT }, (_, index) =>
          (i >> index) & 1 ? 'gear' : 'belt'
        )
      );
    }

    for (const level of BUILDER_LEVELS) {
      const solvable = allParts.some((parts) => checkBuilderAnswer(level, parts) === 'ok');
      expect(solvable, `уровень «${level.title}» должен иметь решение`).toBe(true);
    }
  });
});

describe('3-й уровень конструктора (BUILDER_LEVELS[2])', () => {
  const level = BUILDER_LEVELS[2];
  const solutions: Part[][] = [
    ['gear', 'gear', 'belt'],
    ['gear', 'belt', 'gear'],
    ['belt', 'gear', 'gear'],
  ];

  it('содержит корректные номер, цель, ограничение и тексты', () => {
    expect(level.id).toBe(3);
    expect(level.id - 1).toBe(2);
    expect(BUILDER_LEVELS[level.id - 1]).toBe(level);
    expect(level.goal).toBe('cw');
    expect(level.gears).toBe(2);
    expect(level.hint.length).toBeGreaterThan(0);
    expect(level.explain.length).toBeGreaterThan(0);
  });

  it('стартовая раскладка не является решением и даёт wrong_direction', () => {
    expect(INITIAL_BUILDER_PARTS).toEqual(['gear', 'gear', 'gear']);
    expect(builderOutputDirection(INITIAL_BUILDER_PARTS)).toBe('ccw');
    expect(countBuilderGears(INITIAL_BUILDER_PARTS)).toBe(3);
    expect(checkBuilderAnswer(level, INITIAL_BUILDER_PARTS)).toBe('wrong_direction');
  });

  it('все три комбинации 2 шестерни + 1 ремень возвращают ok', () => {
    for (const parts of solutions) {
      expect(builderOutputDirection(parts)).toBe('cw');
      expect(countBuilderGears(parts)).toBe(2);
      expect(checkBuilderAnswer(level, parts)).toBe('ok');
    }
  });

  it('ровно три решения среди всех комбинаций слотов', () => {
    const allParts: Part[][] = [];
    for (let i = 0; i < 2 ** BUILDER_SLOT_COUNT; i++) {
      allParts.push(
        Array.from({ length: BUILDER_SLOT_COUNT }, (_, index) =>
          (i >> index) & 1 ? 'gear' : 'belt'
        )
      );
    }

    const okParts = allParts.filter((parts) => checkBuilderAnswer(level, parts) === 'ok');
    expect(okParts).toHaveLength(3);
    expect(okParts.map((parts) => parts.join(','))).toEqual(
      expect.arrayContaining(solutions.map((parts) => parts.join(',')))
    );
  });

  it('неверное направление даёт wrong_direction', () => {
    const wrongDirectionParts: Part[][] = [
      ['gear', 'gear', 'gear'],
      ['gear', 'belt', 'belt'],
      ['belt', 'gear', 'belt'],
      ['belt', 'belt', 'gear'],
    ];

    for (const parts of wrongDirectionParts) {
      expect(builderOutputDirection(parts)).toBe('ccw');
      expect(checkBuilderAnswer(level, parts)).toBe('wrong_direction');
    }
  });

  it('верное направление без двух шестерён даёт wrong_gear_count', () => {
    const parts: Part[] = ['belt', 'belt', 'belt'];
    expect(builderOutputDirection(parts)).toBe('cw');
    expect(countBuilderGears(parts)).toBe(0);
    expect(checkBuilderAnswer(level, parts)).toBe('wrong_gear_count');
  });

  it('в 3D-механизм каждого решения передаётся ровно один ремень', () => {
    const expectedBelts = [
      { parts: ['gear', 'gear', 'belt'], belt: { a: 2, b: 3 } },
      { parts: ['gear', 'belt', 'gear'], belt: { a: 1, b: 2 } },
      { parts: ['belt', 'gear', 'gear'], belt: { a: 0, b: 1 } },
    ] as const;

    for (const { parts, belt } of expectedBelts) {
      const config = buildBuilderMechanism(parts);
      expect(config.belts).toEqual([belt]);
    }
  });
});
