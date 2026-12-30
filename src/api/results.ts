import { request } from '@/src/api/client';

import type {
  LotteryMeta,
  PageMeta,
  ResultDetail,
  ResultListParams,
  ResultSource,
  ResultSummary,
  TicketCheckResponse,
  TicketOcrResponse,
} from './ts/result';

/** 彩种配置列表。 */
export async function fetchLotteriesApi(signal?: AbortSignal): Promise<LotteryMeta[]> {
  const { data } = await request<LotteryMeta[]>({ path: '/api/v1/lotteries', signal });
  return data;
}

export interface ResultListResponse {
  items: ResultSummary[];
  meta: PageMeta | null;
}

/** 结果列表（分页，游标优先）。 */
export async function fetchResultsApi(params: ResultListParams, signal?: AbortSignal): Promise<ResultListResponse> {
  const { data } = await request<ResultListResponse>({ path: '/api/v1/results', params: { ...params }, signal });
  return data;
}

/** 结果详情。 */
export async function fetchResultDetailApi(resultId: string, signal?: AbortSignal): Promise<ResultDetail> {
  const { data } = await request<ResultDetail>({ path: `/api/v1/results/${resultId}`, signal });
  return data;
}

/** 来源追溯。 */
export async function fetchResultSourceApi(resultId: string, signal?: AbortSignal): Promise<ResultSource> {
  const { data } = await request<ResultSource>({ path: `/api/v1/results/${resultId}/source`, signal });
  return data;
}

/** 单期号码核验（1–100 个）。 */
export async function fetchTicketCheckApi(
  resultId: string,
  tickets: string[],
  signal?: AbortSignal,
): Promise<TicketCheckResponse> {
  const { data } = await request<TicketCheckResponse>({
    path: `/api/v1/results/${resultId}/ticket-check`,
    method: 'POST',
    data: { tickets, includePrize: true },
    signal,
  });
  return data;
}

/**
 * 票面照片 OCR 识别。上传照片，后端返回识别票号。
 * `data` 为 FormData（客户端在 service 层构造，含 `file` 字段），走 multipart/form-data。
 * 契约 v1.3.0 暂无此端点，联调前与后端确认字段口径。
 */
export async function fetchTicketOcrApi(formData: FormData, signal?: AbortSignal): Promise<TicketOcrResponse> {
  const { data } = await request<TicketOcrResponse>({
    path: '/api/v1/ocr/ticket',
    method: 'POST',
    data: formData,
    signal,
  });
  return data;
}
