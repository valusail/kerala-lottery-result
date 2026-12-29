/**
 * 本地 mock 数据：结构严格对齐 src/api/ts/result.ts 的 DTO，后续接正式接口时无需改页面。
 * 通过 EXPO_PUBLIC_USE_MOCK=1 启用（.env.development 默认开）。
 * 数值参照 Figma 设计稿各屏文案（Bhagyathara / Karunya Plus 等）。
 */
import type {
  LotteryMeta,
  PageMeta,
  ResultDetail,
  ResultSource,
  ResultSummary,
  TicketCheckResponse,
} from './ts/result';

export interface MockResultListResponse {
  items: ResultSummary[];
  meta: PageMeta | null;
}

export const MOCK_LOTTERIES: LotteryMeta[] = [
  {
    code: 'BT',
    name: 'Bhagyathara',
    shortCode: 'BT',
    malayalamName: 'ഭാഗ്യതാര',
    category: 'weekly',
    drawWeekday: 1,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'SS',
    name: 'Sthree Sakthi',
    shortCode: 'SS',
    malayalamName: 'സ്ത്രീശക്തി',
    category: 'weekly',
    drawWeekday: 2,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'DL',
    name: 'Dhanalekshmi',
    shortCode: 'DL',
    malayalamName: 'ധനലക്ഷ്മി',
    category: 'weekly',
    drawWeekday: 3,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'KN',
    name: 'Karunya Plus',
    shortCode: 'KN',
    malayalamName: 'കാരുണ്യ പ്ലസ്',
    category: 'weekly',
    drawWeekday: 4,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'SK',
    name: 'Suvarna Keralam',
    shortCode: 'SK',
    malayalamName: 'സ്വർണ കേരളം',
    category: 'weekly',
    drawWeekday: 5,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'KR',
    name: 'Karunya',
    shortCode: 'KR',
    malayalamName: 'കരുണ',
    category: 'weekly',
    drawWeekday: 6,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'SM',
    name: 'Samrudhi',
    shortCode: 'SM',
    malayalamName: 'സമൃദ്ധി',
    category: 'weekly',
    drawWeekday: 7,
    drawTime: '15:00',
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    code: 'XN',
    name: 'Christmas New Year Bumper',
    shortCode: 'XN',
    malayalamName: 'ക്രിസ്മസ് ന്യൂ ഇയർ ബമ്പർ',
    category: 'bumper',
    firstPrize: '25000000',
    ticketPrice: '250',
  },
  {
    code: 'SB',
    name: 'Summer Bumper',
    shortCode: 'SB',
    malayalamName: 'സമ്മർ ബമ്പർ',
    category: 'bumper',
    firstPrize: '10000000',
    ticketPrice: '250',
  },
  {
    code: 'VB',
    name: 'Vishu Bumper',
    shortCode: 'VB',
    malayalamName: 'വിഷു ബമ്പർ',
    category: 'bumper',
    firstPrize: '10000000',
    ticketPrice: '250',
  },
  {
    code: 'MS',
    name: 'Monsoon Bumper',
    shortCode: 'MS',
    malayalamName: 'മൺസൂൺ ബമ്പർ',
    category: 'bumper',
    firstPrize: '10000000',
    ticketPrice: '250',
  },
  {
    code: 'BR',
    name: 'Onam Bumper',
    shortCode: 'BR',
    malayalamName: 'ഓണം ബമ്പർ',
    category: 'bumper',
    firstPrize: '25000000',
    ticketPrice: '500',
  },
  {
    code: 'PO',
    name: 'Pooja Bumper',
    shortCode: 'PO',
    malayalamName: 'പൂജ ബമ്പർ',
    category: 'bumper',
    firstPrize: '10000000',
    ticketPrice: '300',
  },
];

const D = '2026-12-21T09:00:00Z';
const U = '2026-12-21T10:12:00Z';

export const MOCK_RESULTS: ResultSummary[] = [
  {
    id: 'res_kr_638',
    firstPrizeNumber: 'BJ 834015',
    firstPrizeRegion: 'Palakkad',
    lotteryCode: 'KR',
    lotteryName: 'Karunya',
    drawNo: 'KR-638',
    drawDate: D,
    drawTime: '15:00',
    status: 'PARTIAL',
    version: 1,
    updatedAt: U,
    completeness: { expected: 8, actual: 5, isComplete: false },
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    id: 'res_bt_85',
    firstPrizeNumber: 'BJ 834015',
    firstPrizeRegion: 'Palakkad',
    lotteryCode: 'BT',
    lotteryName: 'Bhagyathara',
    drawNo: 'BT-85',
    drawDate: D,
    drawTime: '15:00',
    status: 'COMPLETE',
    version: 1,
    updatedAt: U,
    completeness: { expected: 8, actual: 8, isComplete: true },
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    id: 'res_sm_40',
    firstPrizeNumber: 'BT 834015',
    firstPrizeRegion: 'Kollam',
    lotteryCode: 'SM',
    lotteryName: 'Samrudhi',
    drawNo: 'SM-40',
    drawDate: D,
    drawTime: '15:00',
    status: 'CORRECTED',
    version: 2,
    updatedAt: U,
    completeness: { expected: 8, actual: 8, isComplete: true },
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    id: 'res_dl_12',
    lotteryCode: 'DL',
    lotteryName: 'Dhanalekshmi',
    drawNo: 'DL-12',
    drawDate: D,
    drawTime: '15:00',
    status: 'PENDING',
    version: 0,
    updatedAt: null,
    completeness: { expected: 8, actual: 0, isComplete: false },
    firstPrize: null,
    ticketPrice: '50',
  },
  {
    id: 'res_sk_22',
    firstPrizeNumber: 'SK 834015',
    firstPrizeRegion: 'Idukki',
    lotteryCode: 'SK',
    lotteryName: 'Suvarna Keralam',
    drawNo: 'SK-22',
    drawDate: D,
    drawTime: '15:00',
    status: 'COMPLETE',
    version: 1,
    updatedAt: U,
    completeness: { expected: 8, actual: 8, isComplete: true },
    firstPrize: '10000000',
    ticketPrice: '50',
  },
  {
    id: 'res_kn_18',
    firstPrizeNumber: 'KN 834015',
    firstPrizeRegion: 'Kannur',
    lotteryCode: 'KN',
    lotteryName: 'Karunya Plus',
    drawNo: 'KN-18',
    drawDate: D,
    drawTime: '15:00',
    status: 'COMPLETE',
    version: 1,
    updatedAt: U,
    completeness: { expected: 8, actual: 8, isComplete: true },
    firstPrize: '10000000',
    ticketPrice: '50',
  },
];

const fourDigits = ['1788', '1856', '1880', '2895'];

export const MOCK_DETAIL: Record<string, ResultDetail> = {
  /** 对齐 Figma 21:2762（首页卡片详情 Partial 态）：Karunya KR-638，仅一等奖号码公布，无金额/地区。 */
  res_kr_638: {
    ...MOCK_RESULTS[0],
    prizes: [{ tier: 'first', label: '1st Prize', amount: null, numbers: ['KA 814615'], region: null }],
    notes: [],
    source: {
      provider: 'Kerala State Lotteries',
      resultUrl: 'https://keralalotteries.kerala.gov.in',
      pdfSha256: null,
      fetchedAt: U,
      parserVersion: 'v1.4.0',
    },
  },
  res_bt_85: {
    ...MOCK_RESULTS[1],
    prizes: [
      { tier: 'first', label: '1st Prize', amount: '10000000', numbers: ['KA 814615'], region: 'Palakkad' },
      {
        tier: 'consolation',
        label: 'Consolation prize',
        amount: '5000',
        numbers: ['BL 834015', 'BM 834015', 'BV 673124'],
      },
      { tier: 'second', label: '2nd Prize', amount: '2500000', numbers: ['BL 834015'], region: 'Kollam' },
      { tier: 'third', label: '3rd Prize', amount: '500000', numbers: ['BL 834015'], region: 'Kannur' },
      {
        tier: 'fourth',
        label: '4th Prize',
        amount: '5000',
        numbers: [...fourDigits, ...fourDigits, ...fourDigits, '1788', '1856', '1880'],
      },
      { tier: 'fifth', label: '5th Prize', amount: '2000', numbers: [...fourDigits, ...fourDigits.slice(0, 2)] },
      {
        tier: 'sixth',
        label: '6th Prize',
        amount: '1000',
        numbers: [...fourDigits, ...fourDigits, ...fourDigits, ...fourDigits, ...fourDigits, ...fourDigits],
      },
      {
        tier: 'seventh',
        label: '7th Prize',
        amount: '500',
        numbers: Array.from({ length: 10 }, () => fourDigits.join(' ')).flat(),
      },
      { tier: 'ninth', label: '9th Prize', amount: '100', numbers: ['1788'] },
    ],
    notes: ['Checked against the official result list'],
    source: {
      provider: 'Kerala State Lotteries',
      resultUrl: 'https://keralalotteries.kerala.gov.in',
      pdfSha256: null,
      fetchedAt: U,
      parserVersion: 'v1.4.0',
    },
  },
};

export const MOCK_SOURCE: Record<string, ResultSource> = {
  res_bt_85: {
    provider: 'Kerala State Lotteries',
    resultUrl: 'https://keralalotteries.kerala.gov.in',
    fetchedAt: U,
    parserVersion: 'v1.4.0',
    checksum: null,
    integrity: [
      { label: 'Draw date verified', ok: true },
      { label: 'Prize tiers complete', ok: true },
      { label: 'No conflicting sources', ok: true },
    ],
  },
};

export const MOCK_TICKET_CHECK: TicketCheckResponse = {
  resultId: 'res_bt_85',
  status: 'COMPLETE',
  items: [
    { ticketNumber: 'KA 814615', matched: true, prizeTier: '1st', prizeAmount: '10000000' },
    { ticketNumber: 'BL 834015', matched: true, prizeTier: 'Consolation', prizeAmount: '5000' },
  ],
  unavailableReason: null,
};

export function mockResultsList(params: Record<string, unknown>): MockResultListResponse {
  let items = [...MOCK_RESULTS];
  const code = params.lotteryCode as string | undefined;
  if (code) items = items.filter((r) => r.lotteryCode === code || r.drawNo.toUpperCase().includes(code.toUpperCase()));
  const status = params.status as string | undefined;
  if (status && status !== 'ALL') items = items.filter((r) => r.status === status);
  const pageSize = Number(params.pageSize ?? 20);
  return { items: items.slice(0, pageSize), meta: null };
}

/**
 * 统一 mock 分发入口。命中返回 ApiResult，未命中返回 null（回落到真实请求）。
 * 在 client.request 顶部调用；正式联调时删除该文件与 client 的注入即可。
 */
export function mockDispatch(
  method: string,
  path: string,
  params?: Record<string, unknown>,
  data?: unknown,
): { code: string; message: string; data: unknown; traceId: string } | null {
  const p = path.replace(/^\/api\/v1/, '').replace(/\/$/, '');

  // POST /results/{id}/ticket-check
  const checkMatch = p.match(/^\/results\/[^/]+\/ticket-check$/);
  if (checkMatch && method === 'POST') {
    const tickets = (data as { tickets?: string[] })?.tickets ?? [];
    return {
      code: '0',
      message: '',
      data: {
        ...MOCK_TICKET_CHECK,
        items: tickets.map((t) => {
          const hit = MOCK_TICKET_CHECK.items.find(
            (i) => i.ticketNumber.replace(/\s/g, '').toUpperCase() === t.replace(/\s/g, '').toUpperCase(),
          );
          return hit ?? { ticketNumber: t, matched: false, prizeTier: null, prizeAmount: null };
        }),
      },
      traceId: 'mock',
    };
  }

  // GET /results/{id}/source
  const sourceMatch = p.match(/^\/results\/([^/]+)\/source$/);
  if (sourceMatch && method === 'GET') {
    const id = sourceMatch[1];
    return {
      code: '0',
      message: '',
      data: MOCK_SOURCE[id] ?? {
        provider: 'Kerala State Lotteries',
        resultUrl: 'https://keralalotteries.kerala.gov.in',
        fetchedAt: U,
        parserVersion: 'v1.4.0',
        checksum: null,
        integrity: [],
      },
      traceId: 'mock',
    };
  }

  // GET /results/{id}
  const detailMatch = p.match(/^\/results\/([^/]+)$/);
  if (detailMatch && method === 'GET') {
    const id = detailMatch[1];
    const detail = MOCK_DETAIL[id];
    if (detail) return { code: '0', message: '', data: detail, traceId: 'mock' };
    const summary = MOCK_RESULTS.find((r) => r.id === id) ?? MOCK_RESULTS[0];
    return {
      code: '0',
      message: '',
      data: {
        ...summary,
        prizes: [],
        notes: [],
        source: { provider: '—', resultUrl: null, pdfSha256: null, fetchedAt: null, parserVersion: null },
      },
      traceId: 'mock',
    };
  }

  // GET /results
  if (p === '/results' && method === 'GET') {
    return { code: '0', message: '', data: mockResultsList(params ?? {}), traceId: 'mock' };
  }

  // GET /lotteries
  if (p === '/lotteries' && method === 'GET') {
    return { code: '0', message: '', data: MOCK_LOTTERIES, traceId: 'mock' };
  }

  return null;
}
