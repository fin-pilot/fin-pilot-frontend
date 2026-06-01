// API client for Personal Finance Management System backend
const API_BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8000";

const TOKEN_KEY = "pfms_token";
const REFRESH_KEY = "pfms_refresh";

export const tokenStore = {
  get: () =>
    typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
  getRefresh: () =>
    typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY),
  setRefresh: (t: string) => localStorage.setItem(REFRESH_KEY, t),
  setBoth: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
};

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

type ReqOpts = {
  method?: string;
  body?: any;
  form?: Record<string, string>;
  multipart?: FormData;
  query?: Record<string, any>;
  auth?: boolean;
  raw?: boolean; // return Response (for blob downloads)
};

let refreshPromise: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const refresh = tokenStore.getRefresh();
  if (!refresh) return null;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      tokenStore.setBoth(data.access_token, data.refresh_token);
      return data.access_token as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

function buildUrl(path: string, query?: Record<string, any>) {
  let url = `${API_BASE_URL}${path}`;
  if (query) {
    const qs = new URLSearchParams(
      Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== "")
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    if (qs) url += (url.includes("?") ? "&" : "?") + qs;
  }
  return url;
}

async function doFetch(url: string, opts: ReqOpts, token: string | null) {
  const { method = "GET", body, form, multipart } = opts;
  const headers: Record<string, string> = {};
  let payload: any;

  if (multipart) {
    payload = multipart; // browser sets Content-Type with boundary
  } else if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    payload = new URLSearchParams(form).toString();
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // Forward UI locale to backend for localized error/recommendation messages.
  if (typeof window !== "undefined") {
    try {
      const lang = localStorage.getItem("finpilot-lang") || "en";
      headers["Accept-Language"] = lang;
    } catch {
      /* ignore */
    }
  }

  return fetch(url, { method, headers, body: payload });
}

export async function api<T = any>(
  path: string,
  opts: ReqOpts = {},
): Promise<T> {
  const { auth = true, raw = false } = opts;
  const url = buildUrl(path, opts.query);
  let token = auth ? tokenStore.get() : null;

  let res = await doFetch(url, opts, token);

  if (res.status === 401 && auth) {
    const newToken = await tryRefresh();
    if (newToken) {
      res = await doFetch(url, opts, newToken);
    } else {
      tokenStore.clear();
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login")
      ) {
        window.location.href = "/login";
      }
    }
  }

  if (raw) return res as any;

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const msg =
      (data && (data.detail?.message || data.detail || data.message)) ||
      res.statusText ||
      "Request failed";
    throw new ApiError(
      typeof msg === "string" ? msg : JSON.stringify(msg),
      res.status,
      data,
    );
  }

  return data as T;
}

export async function apiBlob(path: string, opts: ReqOpts = {}): Promise<Blob> {
  const res = (await api(path, { ...opts, raw: true })) as unknown as Response;
  if (!res.ok) {
    throw new ApiError(`Download failed: ${res.statusText}`, res.status, null);
  }
  return res.blob();
}

function safeJson(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export { API_BASE_URL };
