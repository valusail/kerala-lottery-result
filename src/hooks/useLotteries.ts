import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchLotteryApi, fetchLotteriesApi } from '@/src/api/results';

export interface UseLotteriesOptions {
  enabled?: boolean;
  includeHistory?: boolean;
}

/** 彩种配置（staleTime 30 分钟）。 */
export function useLotteries(options: UseLotteriesOptions | boolean = true) {
  const enabled = typeof options === 'boolean' ? options : (options.enabled ?? true);

  const queryClient = useQueryClient();
  const queryKey = ['lotteries', getRequestLanguage()] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchLotteriesApi({}, signal),
    staleTime: 30 * 60 * 1000,
    enabled,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}

export function useLottery(gameKey: string | null) {
  const queryClient = useQueryClient();
  const queryKey = ['lottery', getRequestLanguage(), gameKey] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchLotteryApi(gameKey!, signal),
    enabled: Boolean(gameKey),
    staleTime: 30 * 60 * 1000,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}
