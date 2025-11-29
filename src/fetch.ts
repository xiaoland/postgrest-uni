import {
  Fetch,
  FetchHeaders,
  FetchRequestInit,
  FetchResponse,
  HeadersInit,
} from './types/common/common'

// WeChat Mini Program global object (declared to avoid TypeScript errors when not available).
declare const wx: undefined | { request?: (...args: any[]) => any }

const isWeChatRequestAvailable =
  typeof wx !== 'undefined' && wx !== null && typeof wx.request === 'function'

const normalizeHeaderName = (name: string) => name.toLowerCase()

export class PostgrestHeaders implements FetchHeaders {
  private headers: Map<string, string>

  constructor(init?: HeadersInit) {
    this.headers = new Map<string, string>()

    if (!init) {
      return
    }

    if (init instanceof PostgrestHeaders) {
      init.forEach((value, name) => {
        this.headers.set(normalizeHeaderName(name), value)
      })
      return
    }

    if (Array.isArray(init)) {
      init.forEach(([name, value]) => {
        this.append(name, value)
      })
      return
    }

    Object.entries(init).forEach(([name, value]) => {
      this.append(name, value)
    })
  }

  append(name: string, value: string): void {
    const normalized = normalizeHeaderName(name)
    const existing = this.headers.get(normalized)

    if (existing) {
      this.headers.set(normalized, `${existing}, ${value}`)
    } else {
      this.headers.set(normalizeHeaderName(name), value)
    }
  }

  set(name: string, value: string): void {
    this.headers.set(normalizeHeaderName(name), value)
  }

  get(name: string): string | null {
    return this.headers.get(normalizeHeaderName(name)) ?? null
  }

  has(name: string): boolean {
    return this.headers.has(normalizeHeaderName(name))
  }

  forEach(callback: (value: string, name: string) => void): void {
    this.headers.forEach((value, name) => {
      callback(value, name)
    })
  }

  toObject(): Record<string, string> {
    const object: Record<string, string> = {}
    this.headers.forEach((value, name) => {
      object[name] = value
    })
    return object
  }

  clone(): PostgrestHeaders {
    return new PostgrestHeaders(this)
  }
}

class WeChatResponse implements FetchResponse {
  ok: boolean
  status: number
  statusText: string
  headers: PostgrestHeaders
  private rawData: unknown

  constructor({
    status,
    statusText,
    headers,
    data,
  }: {
    status: number
    statusText: string
    headers: PostgrestHeaders
    data: unknown
  }) {
    this.status = status
    this.statusText = statusText
    this.headers = headers
    this.rawData = data
    this.ok = status >= 200 && status < 300
  }

  async text(): Promise<string> {
    if (typeof this.rawData === 'string') {
      return this.rawData
    }

    if (this.rawData === undefined || this.rawData === null) {
      return ''
    }

    try {
      return JSON.stringify(this.rawData)
    } catch {
      return ''
    }
  }
}

const toRequestHeaders = (headers?: HeadersInit): PostgrestHeaders => {
  if (headers instanceof PostgrestHeaders) {
    return headers
  }
  return new PostgrestHeaders(headers)
}

const weChatFetch: Fetch = (input, init: FetchRequestInit = {}) => {
  if (!isWeChatRequestAvailable) {
    return Promise.reject(new Error('WeChat request API unavailable'))
  }

  const url = typeof input === 'string' ? input : input.toString()
  const headers = toRequestHeaders(init.headers)
  const abortSignal = init.signal

  return new Promise<FetchResponse>((resolve, reject) => {
    if (abortSignal?.aborted) {
      reject(abortSignal.reason ?? new Error('Request aborted'))
      return
    }

    let requestTask: { abort?: () => void } | undefined

    const removeAbortListener = () => {
      abortSignal?.removeEventListener('abort', abortHandler)
    }

    const abortHandler = () => {
      try {
        requestTask?.abort?.()
      } finally {
        reject(abortSignal?.reason ?? new Error('Request aborted'))
      }
    }

    requestTask = wx.request!({
      url,
      method: init.method ?? 'GET',
      data: init.body,
      header: headers.toObject(),
      success(response: { statusCode: number; errMsg?: string; header?: Record<string, string>; data: unknown }) {
        removeAbortListener()
        resolve(
          new WeChatResponse({
            status: response.statusCode,
            statusText: response.errMsg ?? '',
            headers: new PostgrestHeaders(response.header ?? {}),
            data: response.data,
          })
        )
      },
      fail(error: { errMsg?: string }) {
        removeAbortListener()
        reject(new Error(error?.errMsg ?? 'WeChat request failed'))
      },
    })

    abortSignal?.addEventListener('abort', abortHandler, { once: true })
  })
}

export const resolveFetch = (customFetch?: Fetch): Fetch => {
  if (customFetch) {
    return customFetch
  }

  if (typeof fetch === 'function') {
    return fetch as Fetch
  }

  if (isWeChatRequestAvailable) {
    return weChatFetch
  }

  throw new Error('No fetch implementation found. Provide a custom fetch function.')
}

export const resolveHeaders = (headers?: HeadersInit): PostgrestHeaders =>
  new PostgrestHeaders(headers)
