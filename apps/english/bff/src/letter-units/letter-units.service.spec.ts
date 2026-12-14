import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@learn-english/db';
import { LetterUnitsService } from './letter-units.service.js';

function setup(unitRows: { word: string }[]) {
  let selectCount = 0;
  const progressRows: { lessonId: string }[] = [];
  type SelectRow = { word: string } | { lessonId: string };
  const where = vi.fn<() => Promise<SelectRow[]>>(() => {
    const rows: SelectRow[] =
      selectCount++ === 0 ? unitRows : progressRows;
    return Promise.resolve(rows);
  });
  const from = vi.fn<() => { where: typeof where }>(() => ({ where }));
  const select = vi.fn<() => { from: typeof from }>(() => ({ from }));
  const onConflictDoNothing = vi.fn<() => Promise<never[]>>(() =>
    Promise.resolve([]),
  );
  const values = vi.fn<
    (value: { userId: string; lessonId: string }) => {
      onConflictDoNothing: typeof onConflictDoNothing;
    }
  >((value) => {
    progressRows.push({ lessonId: value.lessonId });
    return { onConflictDoNothing };
  });
  const insert = vi.fn<() => { values: typeof values }>(() => ({ values }));
  const db = { select, insert } as unknown as Db;

  return {
    service: new LetterUnitsService({ db }),
    insert,
    onConflictDoNothing,
  };
}

describe('LetterUnitsService.submitPractice', () => {
  it('records completion only when the answer matches the published anchor word', async () => {
    const { service, insert, onConflictDoNothing } = setup([{ word: 'Bee' }]);

    const result = await service.submitPractice('student-1', 'B', '  bEe  ');

    expect(result).toEqual({
      isCorrect: true,
      completed: ['letter-unit:B'],
    });
    expect(insert).toHaveBeenCalledOnce();
    expect(onConflictDoNothing).toHaveBeenCalledOnce();
  });

  it('returns corrective feedback without recording completion for a wrong answer', async () => {
    const { service, insert } = setup([{ word: 'Bee' }]);

    const result = await service.submitPractice('student-1', 'B', 'Beeh');

    expect(result).toEqual({
      isCorrect: false,
      completed: [],
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it('rejects practice when no published unit exists', async () => {
    const { service, insert } = setup([]);

    await expect(
      service.submitPractice('student-1', 'B', 'Bee'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(insert).not.toHaveBeenCalled();
  });
});
