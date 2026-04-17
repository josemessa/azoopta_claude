const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface RefreshResponse {
  access_token: string;
  refresh_token: string;
}

class ApiClient {
  private baseUrl: string;
  private refreshPromise: Promise<RefreshResponse> | null = null;

  constructor(baseUrl: string = API_URL) {
    this.baseUrl = baseUrl;
  }

  private getAccessToken(): string | null {
    try {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.state?.accessToken || null;
      }
    } catch {
      // ignore parse errors
    }
    return null;
  }

  private getRefreshToken(): string | null {
    try {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.state?.refreshToken || null;
      }
    } catch {
      // ignore parse errors
    }
    return null;
  }

  private setTokens(accessToken: string, refreshToken: string) {
    try {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.state.accessToken = accessToken;
        parsed.state.refreshToken = refreshToken;
        localStorage.setItem('auth-storage', JSON.stringify(parsed));
      }
    } catch {
      // ignore errors
    }
  }

  private async refreshTokens(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise.then(() => true).catch(() => false);
    }
    this.refreshPromise = this.doRefresh();
    try {
      const result = await this.refreshPromise;
      return result;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async doRefresh(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    const tokens: RefreshResponse = await response.json();
    this.setTokens(tokens.access_token, tokens.refresh_token);
    return true;
  }

  private async request<T>(
    method: string,
    endpoint: string,
    body?: unknown,
    retry = true
  ): Promise<T> {
    const accessToken = this.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const config: RequestInit = {
      method,
      headers,
    };

    if (body) {
      config.body = JSON.stringify(body);
    }

    let response = await fetch(`${this.baseUrl}${endpoint}`, config);

    if (response.status === 401 && retry) {
      try {
        const refreshed = await this.refreshTokens();
        if (refreshed) {
          const newAccessToken = this.getAccessToken();
          headers['Authorization'] = `Bearer ${newAccessToken}`;
          response = await fetch(`${this.baseUrl}${endpoint}`, config);
        } else {
          localStorage.removeItem('auth-storage');
          window.location.href = '/login';
          throw new Error('Session expired');
        }
      } catch {
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
        throw new Error('Session expired');
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>('GET', endpoint);
  }

  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', endpoint, body);
  }

  async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', endpoint, body);
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>('DELETE', endpoint);
  }
}

export const apiClient = new ApiClient();
