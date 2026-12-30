import { request } from '@/src/api/client';

import type {
  CalendarParams,
  DrawPageResponse,
  DrawResponse,
  DrawSearchParams,
  HomeResponse,
  ResultsResponse,
} from './ts/api';

export async function fetchDrawsApi(params: DrawSearchParams = {}, signal?: AbortSignal): Promise<DrawPageResponse> {
  const { data } = await request<DrawPageResponse>({ path: '/api/v1/draws', params: cleanParams(params), signal });
  return data;
}

export async function fetchDrawCalendarApi(params: CalendarParams, signal?: AbortSignal): Promise<string[]> {
  const { data } = await request<string[]>({ path: '/api/v1/draws/calendar', params: cleanParams(params), signal });
  return data;
}

export async function fetchRecentDrawsApi(limit = 10, signal?: AbortSignal): Promise<DrawResponse[]> {
  const { data } = await request<DrawResponse[]>({ path: '/api/v1/draws/recent', params: { limit }, signal });
  return data;
}

export async function fetchTodayDrawsApi(signal?: AbortSignal): Promise<DrawResponse[]> {
  const { data } = await request<DrawResponse[]>({ path: '/api/v1/draws/today', signal });
  return data;
}

export async function fetchUpcomingDrawsApi(
  params: { gameKey?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<DrawResponse[]> {
  const { data } = await request<DrawResponse[]>({
    path: '/api/v1/draws/upcoming',
    params: cleanParams(params),
    signal,
  });
  return data;
}

export async function fetchDrawApi(drawId: string, signal?: AbortSignal): Promise<DrawResponse> {
  const { data } = await request<DrawResponse>({ path: `/api/v1/draws/${encodeURIComponent(drawId)}`, signal });
  return data;
}

export async function fetchDrawResultsApi(
  drawId: string,
  expectedRevision?: number,
  signal?: AbortSignal,
): Promise<ResultsResponse> {
  const { data } = await request<ResultsResponse>({
    path: `/api/v1/draws/${encodeURIComponent(drawId)}/results`,
    params: expectedRevision === undefined ? undefined : { expectedRevision },
    signal,
  });
  return data;
}

function cleanParams<T extends object>(params: T): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
}

export type { HomeResponse };
