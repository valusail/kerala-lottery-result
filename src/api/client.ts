import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { create, isAxiosError, isCancel } from 'axios';

import { mockDispatch } from '@/src/api/mock';

import type { ApiResult } from '@/src/types';

/**
 * 本地 mock 开关（EXPO_PUBLIC_USE_MOCK=1，见 .env.development）。
 * 开启时 request() 优先走 mockDispatch，未命中回落真实网关；
 * 正式联调时删除该开关、mock.ts 与下方注入即可，API 函数无需改动。
 */
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === '1';

function mockLatency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 350));
}

export interface RequestOptions {
  path: `/${string}`;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Record<string, unknown>;
  data?: unknown;
  signal?: AbortSignal;
}

export class RequestError extends Error {
  constructor(
    public readonly kind:
      'configuration' | 'timeout' | 'cancelled' | 'network' | 'http' | 'invalid-response' | 'business',
    public readonly status?: number,
    public readonly userMessage?: string,
  ) {
    super(userMessage ?? kind);
    this.name = 'RequestError';
  }
}

export function isRequestError(error: unknown): error is RequestError {
  return error instanceof RequestError;
}

export function requestResultError(result: Pick<ApiResult<unknown>, 'message'>): RequestError {
  return new RequestError('business', undefined, result.message.trim() || undefined);
}

const gateway = create({ timeout: 10_000, validateStatus: () => true });

/** 启动时不需要网关。发起请求时才校验地址，本地 Web 开发通过 Metro 同源转发。 */
export function gatewayBaseUrl(): string {
  let url: URL;
  try {
    url = new URL(process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '');
  } catch {
    throw new RequestError('configuration');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new RequestError('configuration');
  }
  if (__DEV__ && Platform.OS === 'web' && typeof window !== 'undefined') {
    const { hostname, protocol, origin } = window.location;
    if (protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
      return `${origin}/_kerala_gateway`;
    }
  }
  return url.href;
}

function normalizeResult(value: unknown): ApiResult<unknown> | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('code' in value) ||
    typeof value.code !== 'string' ||
    !('data' in value)
  ) {
    return null;
  }
  const { code, data } = value;
  const traceId = 'traceId' in value && typeof value.traceId === 'string' ? value.traceId : undefined;
  if ('message' in value && typeof value.message === 'string' && traceId !== undefined) {
    return { code, data, message: value.message, traceId };
  }
  if (
    /^\d{4}$/.test(code) &&
    'success' in value &&
    value.success === (code === '0000') &&
    'msg' in value &&
    typeof value.msg === 'string'
  ) {
    return { code: value.success ? '0' : code, data, message: value.msg, traceId: traceId ?? '' };
  }
  return null;
}

/** 业务错误保留响应码交由调用方处理，传输失败与不合法的响应抛出 RequestError。 */
export async function request<T>({
  path,
  method = 'GET',
  params,
  data,
  signal,
}: RequestOptions): Promise<ApiResult<T>> {
  if (!/^\/(?!\/)[^\\]*$/.test(path)) throw new RequestError('configuration');
  // 本地 mock：命中直接返回，未命中回落真实请求。上线删除此段即可。
  if (USE_MOCK && !signal?.aborted) {
    const mocked = mockDispatch(method, path, params, data);
    if (mocked) {
      await mockLatency();
      if (signal?.aborted) throw new RequestError('cancelled');
      return mocked as ApiResult<T>;
    }
  }
  const baseURL = gatewayBaseUrl();
  try {
    const response = await gateway.request<unknown>({
      baseURL,
      url: path,
      method,
      params,
      data,
      signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': data instanceof FormData ? 'multipart/form-data' : 'application/json; charset=utf-8',
        'X-App-Version': Constants.expoConfig?.version ?? '0.0.0',
      },
    });
    const { status } = response;
    const result = normalizeResult(response.data);
    if (!result || (result.code === '0' && (status < 200 || status >= 300))) {
      throw new RequestError(status >= 400 ? 'http' : 'invalid-response', status);
    }
    return result as ApiResult<T>;
  } catch (error) {
    if (isRequestError(error)) throw error;
    if (isCancel(error)) throw new RequestError('cancelled');
    if (isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') throw new RequestError('timeout');
      if (error.response) throw new RequestError('http', error.response.status);
    }
    throw new RequestError('network');
  }
}
