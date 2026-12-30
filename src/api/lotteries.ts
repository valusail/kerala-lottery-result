import { request } from '@/src/api/client';

import type { LotteryResponse } from './ts/api';

export async function fetchLotteriesApi(signal?: AbortSignal): Promise<LotteryResponse[]> {
  const { data } = await request<LotteryResponse[]>({ path: '/api/v1/lotteries', signal });
  return data;
}

export async function fetchLotteryApi(gameKey: string, signal?: AbortSignal): Promise<LotteryResponse | null> {
  const { data } = await request<LotteryResponse | null>({
    path: `/api/v1/lotteries/${encodeURIComponent(gameKey)}`,
    signal,
  });
  return data;
}
