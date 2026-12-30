import { request } from '@/src/api/client';

import type { LotteryResponse } from './ts/api';

export interface LotteryListParams {
  includeHistory?: boolean;
}

export async function fetchLotteriesApi(
  params: LotteryListParams = {},
  signal?: AbortSignal,
): Promise<LotteryResponse[]> {
  const { data } = await request<LotteryResponse[]>({
    path: '/api/v1/lotteries',
    params: Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null)),
    signal,
  });
  return data;
}

export async function fetchLotteryApi(gameKey: string, signal?: AbortSignal): Promise<LotteryResponse | null> {
  const { data } = await request<LotteryResponse | null>({
    path: `/api/v1/lotteries/${encodeURIComponent(gameKey)}`,
    signal,
  });
  return data;
}
