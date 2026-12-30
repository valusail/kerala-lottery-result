import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { create, isAxiosError, isCancel } from 'axios';

import { mockDispatch } from '@/src/api/mock';

import type { ApiResult } from '@/src/types';

/** 本地 mock 仅在环境变量明确开启时使用。 */
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === '1';

let requestLanguage = 'en';

/** 由 i18n Provider 在语言切换时更新，避免请求层依赖 React。 */
export function setRequestLanguage(language: string): void {
  requestLanguage = language.trim() || 'en';
}

export function getRequestLanguage(): string {
  return requestLanguage;
}

function mockLatency(): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(
      resolve,
      process.env.EXPO_PUBLIC_MOCK_LATENCY_MS ? Number(process.env.EXPO_PUBLIC_MOCK_LATENCY_MS) : 350,
    ),
  );
}

export interface RequestOptions {
  path: `/${string}`;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Record<string, unknown>;
  data?: unknown;
  signal?: AbortSignal;
}

export type RequestErrorKind =
  'configuration' | 'timeout' | 'cancelled' | 'network' | 'http' | 'invalid-response' | 'business';

export class RequestError extends Error {
  constructor(
    public readonly kind: RequestErrorKind,
    public readonly status?: number,
    public readonly userMessage?: string,
    public readonly code?: string,
    public readonly requestId?: string,
    public readonly retryAfter?: string,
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

/** 启动时不需要网关，发起请求时才校验地址。 */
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

interface NormalizedEnvelope {
  code: string;
  success: boolean;
  message: string;
  data: unknown;
}

function normalizeResult(value: unknown): NormalizedEnvelope | null {
  if (!value || typeof value !== 'object') return null;
  if (!('code' in value) || typeof value.code !== 'string') return null;
  if (!('success' in value) || typeof value.success !== 'boolean') return null;
  if (!('msg' in value) || typeof value.msg !== 'string') return null;
  if (!('data' in value)) return null;
  return {
    code: value.code,
    success: value.success,
    message: value.msg,
    data: value.data,
  };
}

function isFormDataValue(value: unknown): value is FormData {
  return Boolean(value && typeof value === 'object' && typeof (value as { append?: unknown }).append === 'function');
}

/** 统一处理 Apifox envelope、业务码、传输错误和取消。 */
export async function request<T>({
  path,
  method = 'GET',
  params,
  data,
  signal,
}: RequestOptions): Promise<ApiResult<T>> {
  if (!/^\/(?!\/)[^\\]*$/.test(path)) throw new RequestError('configuration');

  if (USE_MOCK && !signal?.aborted) {
    const mocked = mockDispatch(method, path, params, data);
    if (mocked) {
      await mockLatency();
      if (signal?.aborted) throw new RequestError('cancelled');
      const raw = mocked as ApiResult<T> & { msg?: string; success?: boolean };
      const result = {
        ...raw,
        code: raw.code === '0' ? '0000' : raw.code,
        message: raw.message ?? raw.msg ?? '',
      };
      if (result.code !== '0000') {
        throw new RequestError('business', undefined, result.message, result.code, result.requestId, result.retryAfter);
      }
      return result;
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
        'Accept-Language': requestLanguage,
        ...(isFormDataValue(data) ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
        'X-App-Version': Constants.expoConfig?.version ?? '0.0.0',
      },
    });
    const { status, headers } = response;
    const requestId = typeof headers?.['x-request-id'] === 'string' ? headers['x-request-id'] : undefined;
    const retryAfter = typeof headers?.['retry-after'] === 'string' ? headers['retry-after'] : undefined;
    const result = normalizeResult(response.data);
    if (!result) {
      throw new RequestError(
        status >= 400 ? 'http' : 'invalid-response',
        status,
        undefined,
        undefined,
        requestId,
        retryAfter,
      );
    }
    if (result.code !== '0000' || !result.success) {
      throw new RequestError('business', status, result.message, result.code, requestId, retryAfter);
    }
    if (status < 200 || status >= 300) {
      throw new RequestError('http', status, result.message, result.code, requestId, retryAfter);
    }
    return {
      code: result.code,
      data: result.data as T,
      message: result.message,
      traceId: requestId,
      requestId,
      retryAfter,
    };
  } catch (error) {
    if (isRequestError(error)) throw error;
    if (isCancel(error)) throw new RequestError('cancelled');
    if (isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') throw new RequestError('timeout');
      if (error.response) {
        const requestId =
          typeof error.response.headers?.['x-request-id'] === 'string'
            ? error.response.headers['x-request-id']
            : undefined;
        const retryAfter =
          typeof error.response.headers?.['retry-after'] === 'string'
            ? error.response.headers['retry-after']
            : undefined;
        throw new RequestError('http', error.response.status, undefined, undefined, requestId, retryAfter);
      }
    }
    throw new RequestError('network');
  }
}
