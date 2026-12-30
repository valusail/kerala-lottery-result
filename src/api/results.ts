import { isRequestError, request } from '@/src/api/client';
import { fetchConfigApi } from '@/src/api/config';
import {
  fetchDrawApi,
  fetchDrawResultsApi,
  fetchDrawsApi,
  fetchRecentDrawsApi,
  fetchTodayDrawsApi,
  fetchUpcomingDrawsApi,
} from '@/src/api/draws';
import { fetchLotteriesApi as fetchWireLotteriesApi, type LotteryListParams } from '@/src/api/lotteries';

import type { DrawResponse, DrawSearchParams, LotteryResponse, PrizeResponse, ResultsResponse } from './ts/api';
import type {
  LotteryMeta,
  PageMeta,
  PrizeGroup,
  ResultDetail,
  ResultListParams,
  ResultSource,
  ResultStatus,
  ResultSummary,
  TicketCheckResponse,
} from './ts/result';

export interface ResultListResponse {
  items: ResultSummary[];
  meta: PageMeta;
}

function formatPrizeNumber(entry: PrizeResponse): string {
  return entry.numberType === 'FULL' && entry.series ? `${entry.series} ${entry.numberValue}` : entry.numberValue;
}

function toLotteryMeta(item: LotteryResponse): LotteryMeta {
  return {
    code: item.gameKey,
    name: item.name,
    shortCode: item.shortCode ?? item.gameKey,
    category: item.gameType === 'BUMPER' ? 'bumper' : 'weekly',
    drawWeekday: item.drawWeekday ?? undefined,
    drawMonth: item.drawMonth ?? undefined,
    drawTime: item.drawTime ?? undefined,
    firstPrize: item.firstPrizeAmount,
    ticketPrice: item.ticketPrice,
  };
}

function toResultSummary(item: DrawResponse): ResultSummary {
  const firstPrizes = Array.isArray(item.firstPrizes) ? item.firstPrizes : [];
  const first = firstPrizes[0];
  return {
    id: item.id,
    lotteryCode: item.gameKey,
    lotteryName: item.name,
    drawNo: item.drawNo,
    drawDate: item.drawDate,
    drawTime: item.scheduledAt,
    status: item.resultStatus as ResultStatus,
    version: item.version ?? item.revision,
    updatedAt: item.updatedAt,
    completeness: {
      expected: null,
      actual: firstPrizes.length,
      isComplete: ['PROVISIONAL', 'COMPLETE', 'CORRECTED'].includes(item.resultStatus),
    },
    firstPrize: first?.amount ?? null,
    firstPrizeNumber: first
      ? formatPrizeNumber(first)
      : item.partialPreview
        ? `${item.partialPreview.series} ${item.partialPreview.numberValue}`
        : null,
    firstPrizeRegion: first?.location ?? null,
    ticketPrice: null,
  };
}

function groupPrizeEntries(entries: PrizeResponse[]): PrizeGroup[] {
  const groups = new Map<string, PrizeGroup>();
  for (const entry of entries) {
    const current = groups.get(entry.prizeTier) ?? {
      tier: entry.prizeTier,
      label: entry.prizeTier === '1' ? '1st Prize' : `${entry.prizeTier}th Prize`,
      amount: entry.amount,
      numbers: [],
      region: entry.location,
    };
    current.numbers.push(formatPrizeNumber(entry));
    if (!current.amount) current.amount = entry.amount;
    if (!current.region && entry.location) current.region = entry.location;
    groups.set(entry.prizeTier, current);
  }
  return [...groups.values()];
}

function toResultDetail(draw: DrawResponse, results: ResultsResponse): ResultDetail {
  return {
    ...toResultSummary(draw),
    prizes: groupPrizeEntries(results.entries),
    notes: results.available ? [] : ['Prize numbers are not available yet.'],
    source: {
      provider: draw.sourceCode ?? 'Kerala State Lotteries',
      resultUrl: null,
      pdfSha256: null,
      fetchedAt: draw.updatedAt,
      parserVersion: null,
    },
  };
}

/** 彩种配置列表，保留旧页面所需的 view model。 */
export async function fetchLotteriesApi(params: LotteryListParams = {}, signal?: AbortSignal): Promise<LotteryMeta[]> {
  const data = await fetchWireLotteriesApi(params, signal);
  return data.map(toLotteryMeta);
}

export async function fetchLotteryApi(gameKey: string, signal?: AbortSignal): Promise<LotteryMeta | null> {
  const { data } = await request<LotteryResponse | null>({
    path: `/api/v1/lotteries/${encodeURIComponent(gameKey)}`,
    signal,
  });
  return data ? toLotteryMeta(data) : null;
}

function toDrawParams(params: ResultListParams): DrawSearchParams {
  return {
    gameKey: params.lotteryCode,
    fromDate: params.from,
    toDate: params.to,
    status: params.status,
    statusGroup: params.statusGroup,
    includeFirstPrizes: params.includeFirstPrizes,
    page: params.page,
    pageSize: params.pageSize,
  };
}

/** 结果列表兼容适配器，底层调用新的 /draws。 */
export async function fetchResultsApi(
  params: ResultListParams = {},
  signal?: AbortSignal,
): Promise<ResultListResponse> {
  const data = await fetchDrawsApi(toDrawParams(params), signal);
  return {
    items: data.items.map(toResultSummary),
    meta: {
      nextCursor: null,
      page: data.page,
      pageSize: data.pageSize,
      total: data.total,
    },
  };
}

/** 结果详情兼容适配器，底层调用 /draws/{id} 与 /results。 */
export async function fetchResultDetailApi(resultId: string, signal?: AbortSignal): Promise<ResultDetail> {
  let draw = await fetchDrawApi(resultId, signal);
  try {
    const results = await fetchDrawResultsApi(resultId, draw.revision, signal);
    return toResultDetail(results.draw ?? draw, results);
  } catch (error) {
    if (!isRequestError(error) || error.code !== '1002') throw error;
    draw = await fetchDrawApi(resultId, signal);
    const results = await fetchDrawResultsApi(resultId, draw.revision, signal);
    return toResultDetail(results.draw ?? draw, results);
  }
}

/** 来源追溯已由应用配置提供官方地址。 */
export async function fetchResultSourceApi(resultId: string, signal?: AbortSignal): Promise<ResultSource> {
  const [draw, config] = await Promise.all([fetchDrawApi(resultId, signal), fetchConfigApi(signal)]);
  return {
    provider: draw.sourceCode ?? 'Kerala State Lotteries',
    resultUrl: config.officialUrl,
    fetchedAt: draw.updatedAt,
    parserVersion: null,
    checksum: null,
    integrity: [],
  };
}

function normalizeTicket(value: string): string {
  return value.replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

function matchesEntry(ticket: string, entry: PrizeResponse): boolean {
  const normalized = normalizeTicket(ticket);
  const number = normalizeTicket(entry.numberValue);
  if (entry.numberType === 'SUFFIX') return normalized.endsWith(number);
  return normalized === normalizeTicket(`${entry.series}${entry.numberValue}`);
}

/** 本地号码核验兼容适配器，服务端配置为 serverTicketCheck=false。 */
export async function fetchTicketCheckApi(
  resultId: string,
  tickets: string[],
  signal?: AbortSignal,
): Promise<TicketCheckResponse> {
  const draw = await fetchDrawApi(resultId, signal);
  const results = await fetchDrawResultsApi(resultId, draw.revision, signal);
  const canDecide = results.available && ['PROVISIONAL', 'COMPLETE', 'CORRECTED'].includes(results.draw.resultStatus);
  return {
    resultId,
    status: results.draw.resultStatus as ResultStatus,
    items: tickets.map((ticketNumber) => {
      const hit = canDecide ? results.entries.find((entry) => matchesEntry(ticketNumber, entry)) : undefined;
      return {
        ticketNumber,
        matched: Boolean(hit),
        prizeTier: hit?.prizeTier ?? null,
        prizeAmount: hit?.amount ?? null,
      };
    }),
    unavailableReason: canDecide ? null : 'Prize numbers are not available yet.',
  };
}

export async function fetchHomeDrawsApi(signal?: AbortSignal): Promise<DrawResponse[]> {
  return fetchTodayDrawsApi(signal);
}

export async function fetchRecentDrawsCompatApi(limit = 10, signal?: AbortSignal): Promise<ResultSummary[]> {
  const data = await fetchRecentDrawsApi(limit, signal);
  return data.map(toResultSummary);
}

export async function fetchUpcomingDrawsCompatApi(
  params: { gameKey?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<ResultSummary[]> {
  const data = await fetchUpcomingDrawsApi(params, signal);
  return data.map(toResultSummary);
}

export { groupPrizeEntries, toResultDetail, toResultSummary };
