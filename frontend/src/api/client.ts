export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

interface Problem { detail?: string; title?: string; code?: string }

// The token belongs to the signed-in user, so it is dropped whenever the user changes.
let csrfToken: string | null = null
export function forgetCsrfToken() {
  csrfToken = null
}

async function getCsrfToken(): Promise<string> {
  csrfToken ??= (await request<{ token: string }>('GET', '/api/auth/csrf')).token
  return csrfToken
}

async function request<T>(method: string, url: string, body?: unknown, canRetry = true): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (method !== 'GET') headers['X-CSRF-TOKEN'] = await getCsrfToken()
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(url, { method, headers, body: isForm ? body : body === undefined ? null : JSON.stringify(body) })
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0)
  }

  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as Problem
    if (problem.code === 'csrf' && canRetry) {
      // Signed in or out in another tab: take the new token and try once more.
      forgetCsrfToken()
      return request<T>(method, url, body, false)
    }
    throw new ApiError(problem.detail ?? fallbackMessage(response.status), response.status, problem.code)
  }

  return (response.status === 204 ? undefined : await response.json()) as T
}

function fallbackMessage(status: number) {
  if (status === 401) return 'Phiên đăng nhập đã hết. Đăng nhập lại.'
  if (status === 429) return 'Thử quá nhiều lần. Đợi một phút rồi thử lại.'
  if (status === 413) return 'Tệp quá lớn.'
  return 'Có lỗi ngoài dự kiến. Thử lại sau.'
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body),
  delete: (url: string) => request<void>('DELETE', url),
}
