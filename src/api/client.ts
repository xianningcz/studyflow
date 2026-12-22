export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(
    kind: ApiErrorKind,
    message: string,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.status = options.status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '未知错误';
}

export interface RequestOptions {
  signal?: AbortSignal;
  method?: string;
  body?: unknown;
}

export async function requestJson(path: string, options: RequestOptions = {}): Promise<unknown> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError('network', '网络连接失败，请检查网络后重试', { cause: error });
  }

  if (!response.ok) {
    let detail = '';
    try {
      detail = (await response.text()).slice(0, 200);
    } catch {
      /* 读取错误响应体失败时仍保留状态码信息 */
    }
    throw new ApiError(
      'http',
      `请求失败（HTTP ${response.status}）${detail ? `：${detail}` : ''}`,
      {
        status: response.status,
      },
    );
  }

  if (response.status === 204) return undefined;

  try {
    const data: unknown = await response.json();
    if (isRecord(data) && data.ok === false) {
      throw new ApiError('business', typeof data.error === 'string' ? data.error : '业务处理失败');
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (isAbortError(error)) throw error;
    throw new ApiError('parse', '响应数据解析失败', { cause: error });
  }
}
