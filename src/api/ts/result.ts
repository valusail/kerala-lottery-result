import type { StatusGroup } from './api';

/**
 * Kerala Lottery Results — 后端 DTO 契约。
 * 字段以技术方案第 6/7 节的 API 契约为准；状态枚举 A4（Full/Flash 映射）未定，
 * 这里按技术方案 ResultStatus 六态定义，前端只做稳定映射，文案/图标用 ResultStatus 兜底。
 */

/** 结果状态。A4 未定前以六态为准，UI 用映射表转展示。 */
export type ResultStatus =
  'PENDING' | 'PARTIAL' | 'PROVISIONAL' | 'COMPLETE' | 'CORRECTED' | 'PARSE_FAILED' | 'UNAVAILABLE' | 'REVIEWING';

export interface Completeness {
  expected: number | null;
  actual: number;
  isComplete: boolean;
}

/** 结果列表项 / 摘要。 */
export interface ResultSummary {
  id: string;
  lotteryCode: string;
  lotteryName: string;
  /** 期号，如 `KR-638`。 */
  drawNo: string;
  /** ISO 8601，展示层转 `DD/MM/YYYY`（Asia/Kolkata）。 */
  drawDate: string;
  /** 开奖时间 ISO 8601，未确认为预计时间。 */
  drawTime: string | null;
  status: ResultStatus;
  version: number;
  updatedAt: string | null;
  completeness: Completeness;
  /** 一等奖金额（字符串，₹），可能为空。 */
  firstPrize: string | null;
  /** 一等奖号码（含系列，如 `BJ 834015`），未公布为空。 */
  firstPrizeNumber?: string | null;
  /** 一等奖地区，未公布为空。 */
  firstPrizeRegion?: string | null;
  /** 彩票票面价格（字符串，₹）。 */
  ticketPrice: string | null;
}

/** 奖级分组。 */
export interface PrizeGroup {
  tier: string;
  /** 如 `1st Prize` / `Consolation prize`。 */
  label: string;
  /** 字符串金额（₹），未公布为 null。 */
  amount: string | null;
  /** 号码数组，元素为纯数字字符串或 `系列+号码`（如 `BL 834015`）。 */
  numbers: string[];
  /** 中奖地区（一等奖等可能带）。 */
  region?: string | null;
}

/** 结果详情。 */
export interface ResultDetail extends ResultSummary {
  prizes: PrizeGroup[];
  notes: string[];
  source: {
    provider: string;
    resultUrl: string | null;
    pdfSha256: string | null;
    fetchedAt: string | null;
    parserVersion: string | null;
  };
}

/** 来源追溯（来源页）。 */
export interface ResultSource {
  provider: string;
  resultUrl: string | null;
  fetchedAt: string | null;
  parserVersion: string | null;
  checksum: string | null;
  /** 校验摘要（通过/未通过项）。 */
  integrity: { label: string; ok: boolean }[];
}

/** 单期号码核验请求项。 */
export interface TicketCheckItem {
  ticketNumber: string;
  matched: boolean;
  prizeTier: string | null;
  prizeAmount: string | null;
}

/** 号码核验响应。 */
export interface TicketCheckResponse {
  resultId: string;
  status: ResultStatus;
  items: TicketCheckItem[];
  /** 无法判定原因（PARTIAL/PENDING/UNAVAILABLE 时非空）。 */
  unavailableReason: string | null;
}

/** 票面照片 OCR 响应（后端识别）。 */
export interface TicketOcrResponse {
  /** 最佳命中票号（如 `BT 236935`）；识别不出为 null。 */
  ticket: string | null;
  /** 同框多张票的候选（识别顺序，可能含 `ticket`），供用户选择。 */
  candidates: string[];
  /** 后端返回的原始识别文本（调试/人工核对）。 */
  rawText?: string;
}

/** 彩种（配置下发）。 */
export interface LotteryMeta {
  code: string;
  /** 完整名，如 `Karunya Plus`。 */
  name: string;
  /** 简称/缩写，如 `KN`。 */
  shortCode: string;
  /** Malayalam 副名（可能为空）。 */
  malayalamName?: string;
  /** 分类：`weekly` 常规 / `bumper` 年度特别。 */
  category: 'weekly' | 'bumper';
  /** 开奖星期（1=周一…7=周日），bumper 可为空。 */
  drawWeekday?: number;
  /** 特别彩参考月份（1-12），周彩可为空。 */
  drawMonth?: number;
  /** 开奖时间 `HH:mm`（IST 业务时区）。 */
  drawTime?: string;
  /** 一等奖金额（字符串）。 */
  firstPrize?: string | null;
  /** 票面价格（字符串）。 */
  ticketPrice?: string | null;
}

/** 分页游标元信息。 */
export interface PageMeta {
  /** 下一页游标，null 表示到底。 */
  nextCursor: string | null;
  total: number | null;
  /** 当前页码，从 1 开始。 */
  page: number;
  /** 服务端实际返回的每页条数。 */
  pageSize: number;
}

/** 结果列表查询参数。 */
export interface ResultListParams {
  lotteryCode?: string;
  /** ISO 8601 日期 `YYYY-MM-DD`。 */
  from?: string;
  to?: string;
  status?: ResultStatus;
  statusGroup?: StatusGroup;
  includeFirstPrizes?: boolean;
  page?: number;
  pageSize?: number;
  cursor?: string;
}
