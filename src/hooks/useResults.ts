import { infiniteQueryOptions, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchResultsApi } from '@/src/api/results';

import type { ResultListParams } from '@/src/api/ts/result';

export const RESULTS_STALE_MS = 60 * 1000;

/** 结果列表（默认 60 秒 staleTime），支持按页追加。 */
export function useResults(params: ResultListParams) {
  const queryClient = useQueryClient();
  const queryKey = ['results', getRequestLanguage(), params] as const;
  const options = infiniteQueryOptions({
    queryKey,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => fetchResultsApi({ ...params, page: pageParam }, signal),
    getNextPageParam: (lastPage) => {
      const { page, pageSize, total } = lastPage.meta;
      if (lastPage.items.length === 0 || total === null || pageSize <= 0 || page * pageSize >= total) {
        return undefined;
      }
      return page + 1;
    },
    staleTime: RESULTS_STALE_MS,
  });
  const query = useInfiniteQuery(options);

  const seen = new Set<string>();
  const items =
    query.data?.pages
      .flatMap((page) => page.items)
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      }) ?? [];
  const total = query.data?.pages[0]?.meta.total ?? null;

  async function refreshFirstPage(): Promise<void> {
    await queryClient.cancelQueries({ queryKey, exact: true });
    try {
      await queryClient.infiniteQuery({ ...options, pages: 1 });
    } catch {
      // The query state retains the previous pages and exposes the error to the page.
    }
  }

  return { ...query, items, total, refreshFirstPage, refresh: refreshFirstPage };
}
