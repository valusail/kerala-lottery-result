/** 统一后的接口响应，保留 Apifox 原始业务码。 */
export interface ApiResult<T> {
  code: string;
  message: string;
  data: T;
  traceId?: string;
  requestId?: string;
  retryAfter?: string;
}
