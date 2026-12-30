import { request } from '@/src/api/client';

import type { MobileConfigResponse } from './ts/api';

export async function fetchConfigApi(signal?: AbortSignal): Promise<MobileConfigResponse> {
  const { data } = await request<MobileConfigResponse>({ path: '/api/v1/config', signal });
  return data;
}
