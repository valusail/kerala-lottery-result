import { request } from '@/src/api/client';

import type { HomeResponse } from './ts/api';

export async function fetchHomeApi(signal?: AbortSignal): Promise<HomeResponse> {
  const { data } = await request<HomeResponse>({ path: '/api/v1/home', signal });
  return data;
}
