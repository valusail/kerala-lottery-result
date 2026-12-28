/** 所有接口共用的响应结构。 */
export interface ApiResult<T> {
  /** 成功码统一为字符串 '0'。 */
  code: string;
  message: string;
  data: T;
  traceId: string;
}
