import type {
  ApiErrorBody,
  GlucoseReport,
  Reading,
  ReadingSlot,
  ReadingsListResponse,
  User,
} from '../types/index';

function buildApiUrl(path: string): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!rawBase || rawBase === '/api') {
    return path;
  }
  const normalizedBase = rawBase.endsWith('/api') ? rawBase.slice(0, -4) : rawBase;
  return `${normalizedBase}${path}`;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedHandler = (message: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'SweetyClient');
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the Sweety server. Please check your connection and try again.',
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    const message = errorBody?.error?.message || 'Something went wrong. Please try again.';

    if (
      response.status === 401 &&
      path !== '/api/auth/login' &&
      path !== '/api/auth/register' &&
      unauthorizedHandler
    ) {
      unauthorizedHandler(message);
    }

    throw new ApiClientError(
      response.status,
      errorBody?.error?.code || 'REQUEST_FAILED',
      message,
      errorBody?.error?.details,
    );
  }

  return payload as T;
}

export const authApi = {
  register(data: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ user: User }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  login(data: { email: string; password: string }): Promise<{ user: User }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  logout(): Promise<{ message: string }> {
    return request('/api/auth/logout', {
      method: 'POST',
    });
  },

  session(): Promise<{ authenticated: boolean; user: User | null }> {
    return request('/api/auth/session', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  me(): Promise<{ user: User }> {
    return request('/api/auth/me', {
      method: 'GET',
    });
  },
};

export interface ListReadingsParams {
  date?: string;
  startDate?: string;
  endDate?: string;
  slot?: ReadingSlot | '';
  page?: number;
  limit?: number;
}

export const readingsApi = {
  list(params: ListReadingsParams = {}): Promise<ReadingsListResponse> {
    const search = new URLSearchParams();
    if (params.date) search.set('date', params.date);
    if (params.startDate) search.set('startDate', params.startDate);
    if (params.endDate) search.set('endDate', params.endDate);
    if (params.slot) search.set('slot', params.slot);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request(`/api/readings${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },

  getById(id: string): Promise<{ reading: Reading }> {
    return request(`/api/readings/${encodeURIComponent(id)}`, { method: 'GET' });
  },

  create(data: { date: string; slot: ReadingSlot; value: number }): Promise<{ reading: Reading }> {
    return request('/api/readings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update(
    id: string,
    data: { date?: string; slot?: ReadingSlot; value?: number },
  ): Promise<{ reading: Reading }> {
    return request(`/api/readings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  remove(id: string): Promise<{ message: string }> {
    return request(`/api/readings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

export const reportsApi = {
  daily(date: string): Promise<GlucoseReport> {
    return request(`/api/reports/daily?date=${encodeURIComponent(date)}`, { method: 'GET' });
  },

  monthToDate(date: string): Promise<GlucoseReport> {
    return request(`/api/reports/month-to-date?date=${encodeURIComponent(date)}`, {
      method: 'GET',
    });
  },

  monthly(date: string): Promise<GlucoseReport> {
    return request(`/api/reports/monthly?date=${encodeURIComponent(date)}`, { method: 'GET' });
  },
};

export const healthApi = {
  check(): Promise<{ status: string; database: string; timezone: string }> {
    return request('/api/health', { method: 'GET' });
  },
};
