/** Wire DTOs for Kerala Lottery mobile API v1.6.0. */

export type ApiCode = string;

export interface ApiEnvelope<T> {
  code: ApiCode;
  success: boolean;
  msg: string;
  data: T;
}

export type DrawResultStatus =
  'PENDING' | 'PARTIAL' | 'PROVISIONAL' | 'COMPLETE' | 'CORRECTED' | 'PARSE_FAILED' | 'UNAVAILABLE' | 'REVIEWING';

export type GameType = 'WEEKLY' | 'BUMPER';
export type ComparisonStatus = 'WAITING' | 'MATCH' | 'CONFLICT' | 'RESOLVED';
export type NumberType = 'FULL' | 'SUFFIX';
export type StatusGroup = 'ALL' | 'FULL' | 'FLASH' | 'CORRECTED' | 'PENDING';

export interface PartialPreviewResponse {
  series: string;
  numberValue: string;
  approvedAt: string;
}

export interface PrizeResponse {
  prizeTier: string;
  tierOrder: number;
  numberType: NumberType;
  series: string;
  numberValue: string;
  amount: string;
  location: string | null;
}

export interface DrawResponse {
  id: string;
  gameKey: string;
  name: string;
  gameType: GameType;
  drawNo: string;
  drawDate: string;
  scheduledAt: string | null;
  resultStatus: DrawResultStatus;
  revision: number;
  comparisonStatus: ComparisonStatus;
  updatedAt: string;
  version: number | null;
  sourceCode: string | null;
  changedTiers: string[];
  partialPreview: PartialPreviewResponse | null;
  /** 首页和列表摘要可能省略一等奖明细，详情接口才保证返回该数组。 */
  firstPrizes?: PrizeResponse[];
}

export interface DrawPageResponse {
  items: DrawResponse[];
  page: number;
  pageSize: number;
  total: number;
}

export interface LotteryResponse {
  gameKey: string;
  name: string;
  gameType: GameType;
  coverage: number;
  nextDraw: string | null;
  shortCode: string | null;
  drawWeekday: number | null;
  drawMonth: number | null;
  drawTime: string | null;
  ticketPrice: string | null;
  firstPrizeAmount: string | null;
  drawsToday: boolean;
}

export interface HomeResponse {
  businessDate: string;
  today: DrawResponse[];
  recent: DrawResponse[];
}

export interface MobileAdResponse {
  slot: string;
  format: string;
  sizeHint: string;
  trigger: string;
  mode: string;
  priority: string;
  androidUnitId: string | null;
  iosUnitId: string | null;
  intervalItems: number | null;
  cooldownMinutes: number | null;
  maxPerTrigger: number | null;
  brand: string | null;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  targetUrl: string | null;
  buttonText: string | null;
  endsAt: string | null;
}

export interface MobileConfigResponse {
  timeZone: string;
  currency: string;
  maxPageSize: number;
  serverTicketCheck: boolean;
  provisionalResults: boolean;
  officialUrl: string;
  drawAlertMode: string;
  adSlots: MobileAdResponse[];
}

export interface ResultsResponse {
  draw: DrawResponse;
  currency: string;
  available: boolean;
  entries: PrizeResponse[];
}

export interface TicketRecognitionResponse {
  recognized: boolean;
  gameKey: string | null;
  drawNo: string | null;
  drawDate: string | null;
  series: string | null;
  ticketNumber: string | null;
  confidence: number | null;
}

export interface DrawSearchParams {
  date?: string;
  fromDate?: string;
  toDate?: string;
  gameKey?: string;
  drawNo?: string;
  status?: DrawResultStatus;
  statusGroup?: StatusGroup;
  q?: string;
  includeFirstPrizes?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CalendarParams {
  fromDate: string;
  toDate: string;
  gameKey?: string;
}

export interface RecognizeTicketFile {
  uri: string;
  name?: string;
  type?: string;
  blob?: Blob;
}
