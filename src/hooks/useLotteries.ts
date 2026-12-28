import { useQuery } from '@tanstack/react-query';

import { fetchLotteriesApi } from '@/src/api/results';

/** 彩种配置（staleTime 30 分钟）。 */
export function useLotteries(enabled = true) {
  return useQuery({
    queryKey: ['lotteries'],
    queryFn: ({ signal }) => fetchLotteriesApi(signal),
    staleTime: 30 * 60 * 1000,
    enabled,
  });
}
