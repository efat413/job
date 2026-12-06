import { AuthStatus, Job, SessionUser, SiteSettings } from '../types';

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      typeof data?.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export function fetchAuthStatus(): Promise<AuthStatus> {
  return apiRequest<AuthStatus>('/api/auth/status');
}

export function loginWithCredentials(email: string, password: string): Promise<{ token: string; user: SessionUser }> {
  return apiRequest<{ token: string; user: SessionUser }>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function registerAccount(
  fullName: string,
  email: string,
  password: string
): Promise<{ token: string; user: SessionUser }> {
  return apiRequest<{ token: string; user: SessionUser }>('/api/auth/register', {
    method: 'POST',
    body: { fullName, email, password },
  });
}

export function bootstrapPreviewAdmin(
  email: string,
  password: string
): Promise<{ token: string; user: SessionUser }> {
  return apiRequest<{ token: string; user: SessionUser }>('/api/auth/bootstrap-admin', {
    method: 'POST',
    body: { email, password },
  });
}

export function fetchSiteSettings(): Promise<{ settings: Partial<SiteSettings> | null }> {
  return apiRequest<{ settings: Partial<SiteSettings> | null }>('/api/site-settings');
}

export function saveSiteSettings(
  settings: SiteSettings,
  token: string
): Promise<{ settings: SiteSettings }> {
  return apiRequest<{ settings: SiteSettings }>('/api/site-settings', {
    method: 'PUT',
    body: settings,
    token,
  });
}

export function fetchOffers(token?: string | null): Promise<{ offers: Job[] }> {
  return apiRequest<{ offers: Job[] }>('/api/offers', { token });
}

export function upsertOffer(
  offer: Partial<Job> & { id?: string },
  token: string
): Promise<{ offer: Job }> {
  if (offer.id) {
    return apiRequest<{ offer: Job }>(`/api/offers/${encodeURIComponent(offer.id)}`, {
      method: 'PUT',
      body: offer,
      token,
    });
  }
  return apiRequest<{ offer: Job }>('/api/offers', {
    method: 'POST',
    body: offer,
    token,
  });
}

export function deleteOfferById(offerId: string, token: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/offers/${encodeURIComponent(offerId)}`,
    {
      method: 'DELETE',
      token,
    }
  );
}

export function syncStarterOffers(offers: Job[], token: string): Promise<{ inserted: number }> {
  return apiRequest<{ inserted: number }>('/api/offers/sync-starters', {
    method: 'POST',
    body: { offers },
    token,
  });
}
