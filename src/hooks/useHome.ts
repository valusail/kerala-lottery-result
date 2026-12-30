import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import { fetchHomeApi } from '@/src/api/home';

export function useHome(enabled = true) {
  const queryClient = useQueryClient();
  const queryKey = ['home', getRequestLanguage()] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchHomeApi(signal),
    staleTime: 60 * 1000,
    enabled,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}
