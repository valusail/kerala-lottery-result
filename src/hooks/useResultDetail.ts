import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchResultDetailApi, fetchResultSourceApi, fetchTicketCheckApi } from '@/src/api/results';

export const RESULT_DETAIL_STALE_MS = 5 * 60 * 1000;
export const RESULT_SOURCE_STALE_MS = 10 * 60 * 1000;

/** 结果详情（staleTime 5 分钟）。 */
export function useResultDetail(resultId: string | null) {
  const queryClient = useQueryClient();
  const queryKey = ['result', getRequestLanguage(), resultId] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchResultDetailApi(resultId!, signal),
    enabled: Boolean(resultId),
    staleTime: RESULT_DETAIL_STALE_MS,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}

/** 来源追溯（staleTime 10 分钟）。 */
export function useResultSource(resultId: string | null) {
  return useQuery({
    queryKey: ['result-source', getRequestLanguage(), resultId],
    queryFn: ({ signal }) => fetchResultSourceApi(resultId!, signal),
    enabled: Boolean(resultId),
    staleTime: RESULT_SOURCE_STALE_MS,
  });
}

/** 号码核验 mutation（结果不写入详情缓存）。 */
export function useTicketCheck() {
  return useMutation({
    mutationFn: ({ resultId, tickets }: { resultId: string; tickets: string[] }) =>
      fetchTicketCheckApi(resultId, tickets),
  });
}
