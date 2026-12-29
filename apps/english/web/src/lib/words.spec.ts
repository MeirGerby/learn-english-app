import { afterEach, describe, expect, it } from 'vitest';
import { queryClient } from './query-client';
import { resolveWordRef } from './words';

describe('resolveWordRef', () => {
  afterEach(() => {
    queryClient.clear();
  });

  it('returns wordId directly when the entry already has an id', () => {
    expect(
      resolveWordRef({
        id: '11111111-1111-4111-8111-111111111111',
        word: 'Hello',
        translation: 'שלום',
        sourceCategory: 'basics',
      }),
    ).toEqual({ wordId: '11111111-1111-4111-8111-111111111111' });
  });

  it('resolves wordId from the cached category query once background fetch completes', () => {
    queryClient.setQueryData(
      ['words', 'basics'],
      [
        {
          id: '22222222-2222-4222-8222-222222222222',
          sourceCategory: 'basics',
          word: 'Hello',
          translation: 'שלום',
          example: 'Hello there.',
        },
      ],
    );

    expect(
      resolveWordRef({
        word: 'hello',
        translation: 'שלום',
        sourceCategory: 'basics',
      }),
    ).toEqual({ wordId: '22222222-2222-4222-8222-222222222222' });
  });

  it('falls back to wordKey with category when the background fetch has not completed', () => {
    expect(
      resolveWordRef({
        word: 'Hello',
        translation: 'שלום',
        sourceCategory: 'foundation',
      }),
    ).toEqual({
      wordKey: {
        category: 'foundation',
        word: 'hello',
        translation: 'שלום',
      },
    });
  });
});
