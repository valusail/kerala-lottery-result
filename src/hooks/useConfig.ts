import { useQuery } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchConfigApi } from '@/src/api/config';

export function useConfig(enabled = true) {
  return useQuery({
    queryKey: ['config', getRequestLanguage()],
    queryFn: ({ signal }) => fetchConfigApi(signal),
    staleTime: 30 * 60 * 1000,
    enabled,
  });
}
