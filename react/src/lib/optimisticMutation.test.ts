import { afterEach, describe, expect, it, vi } from 'vitest';
import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { optimisticMutationOptions } from '@/lib/optimisticMutation';

const KEY = ['items', 'token-1'];

/** A client holding `items` under KEY, with refetches watched. */
function clientWithItems(items: string[]) {
  const client = new QueryClient();
  client.setQueryData(KEY, items);
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  return { client, invalidate };
}

function observe(
  client: QueryClient,
  save: (item: string) => Promise<string[]>,
  seen: string[][],
) {
  return new MutationObserver(
    client,
    optimisticMutationOptions(client, {
      queryKey: KEY,
      save: async (item: string) => {
        seen.push(client.getQueryData<string[]>(KEY) ?? []);
        return save(item);
      },
      showOptimistic: (current: string[], item) => [...current, item],
      showSaved: (_current, saved) => saved,
      failureDescription: 'add item',
    }),
  );
}

describe('optimisticMutationOptions', () => {
  afterEach(() => vi.restoreAllMocks());

  it('ARCH-11 shows the write at once, then the saved answer, then refetches', async () => {
    const { client, invalidate } = clientWithItems(['a']);
    const seen: string[][] = [];

    await observe(client, async () => ['a', 'b', 'c'], seen).mutate('b');

    expect(seen).toEqual([['a', 'b']]);
    expect(client.getQueryData(KEY)).toEqual(['a', 'b', 'c']);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: KEY });
  });

  it('ARCH-11 restores the previous data and rejects when the write is refused', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { client, invalidate } = clientWithItems(['a']);
    const refusal = new Error('limit');

    await expect(
      observe(client, () => Promise.reject(refusal), []).mutate('b'),
    ).rejects.toBe(refusal);

    expect(client.getQueryData(KEY)).toEqual(['a']);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: KEY });
  });
});
