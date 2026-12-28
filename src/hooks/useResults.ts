import { useQuery } from '@tanstack/react-query';

import { fetchResultsApi } from '@/src/api/results';

import type { ResultListParams } from '@/src/api/ts/result';

export const RESULTS_STALE_MS = 60 * 1000;

/** 结果列表（默认 60 秒 staleTime）。 */
export function useResults(params: ResultListParams) {
  return useQuery({
    queryKey: ['results', params],
    queryFn: ({ signal }) => fetchResultsApi(params, signal),
    staleTime: RESULTS_STALE_MS,
  });
}
