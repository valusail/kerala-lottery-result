import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getRequestLanguage } from '@/src/api/client';
import {
  fetchDrawApi,
  fetchDrawCalendarApi,
  fetchDrawResultsApi,
  fetchDrawsApi,
  fetchRecentDrawsApi,
  fetchTodayDrawsApi,
  fetchUpcomingDrawsApi,
} from '@/src/api/draws';

import type { CalendarParams, DrawSearchParams } from '@/src/api/ts/api';

export function useDraws(params: DrawSearchParams = {}, enabled = true) {
  const queryClient = useQueryClient();
  const queryKey = ['draws', getRequestLanguage(), params] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchDrawsApi(params, signal),
    staleTime: 60 * 1000,
    enabled,
  });
  return { ...query, refresh: () => queryClient.invalidateQueries({ queryKey, exact: true }) };
}

export function useDraw(drawId: string | null) {
  return useQuery({
    queryKey: ['draw', getRequestLanguage(), drawId],
    queryFn: ({ signal }) => fetchDrawApi(drawId!, signal),
    enabled: Boolean(drawId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDrawResults(drawId: string | null, expectedRevision?: number) {
  return useQuery({
    queryKey: ['draw-results', getRequestLanguage(), drawId, expectedRevision],
    queryFn: ({ signal }) => fetchDrawResultsApi(drawId!, expectedRevision, signal),
    enabled: Boolean(drawId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDrawCalendar(params: CalendarParams, enabled = true) {
  return useQuery({
    queryKey: ['draw-calendar', getRequestLanguage(), params],
    queryFn: ({ signal }) => fetchDrawCalendarApi(params, signal),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

export function useTodayDraws(enabled = true) {
  return useQuery({
    queryKey: ['draws-today', getRequestLanguage()],
    queryFn: ({ signal }) => fetchTodayDrawsApi(signal),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useRecentDraws(limit = 10, enabled = true) {
  return useQuery({
    queryKey: ['draws-recent', getRequestLanguage(), limit],
    queryFn: ({ signal }) => fetchRecentDrawsApi(limit, signal),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useUpcomingDraws(params: { gameKey?: string; limit?: number } = {}, enabled = true) {
  return useQuery({
    queryKey: ['draws-upcoming', getRequestLanguage(), params],
    queryFn: ({ signal }) => fetchUpcomingDrawsApi(params, signal),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}
