import { describe, expect, it } from 'vitest';
import { queryLoadState } from '@/lib/queryLoadState';

const settled = { isPending: false, isLoadingError: false, isFetching: false };

describe('queryLoadState', () => {
  it('shows loading while the first load runs', () => {
    expect(
      queryLoadState({ ...settled, isPending: true, isFetching: true }),
    ).toEqual({ isLoading: true, hasLoadError: false });
  });

  it('shows the error once a load with nothing to show has failed', () => {
    expect(queryLoadState({ ...settled, isLoadingError: true })).toEqual({
      isLoading: false,
      hasLoadError: true,
    });
  });

  it('shows loading, not the old error, while a failed load runs again', () => {
    expect(
      queryLoadState({ ...settled, isLoadingError: true, isFetching: true }),
    ).toEqual({ isLoading: true, hasLoadError: false });
  });

  it('keeps the data on screen while a background refresh runs', () => {
    expect(queryLoadState({ ...settled, isFetching: true })).toEqual({
      isLoading: false,
      hasLoadError: false,
    });
  });
});
