import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchResultsApi } from '@/src/api/results';

import type { ResultListParams } from '@/src/api/ts/result';

export const RESULTS_STALE_MS = 60 * 1000;

/** 结果列表（默认 60 秒 staleTime）。 */
export function useResults(params: ResultListParams) {
  const queryClient = useQueryClient();
  const queryKey = ['results', getRequestLanguage(), params] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchResultsApi(params, signal),
    staleTime: RESULTS_STALE_MS,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}
