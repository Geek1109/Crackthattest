// Normalized API base URL used across client fetches and workers.
// Strictly sourced from NEXT_PUBLIC_API_BASE_URL at build/runtime.
function normalizeBase(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/\/+$/, '');
  // Allow either "...", or ".../api" in env. Internally we use origin only.
  return cleaned.endsWith('/api') ? cleaned.slice(0, -4) : cleaned;
}

const rawBase = process.env.NEXT_PUBLIC_API_BASE_URL || '';
const normalizedBase = normalizeBase(rawBase);

export function getApiBaseUrl() {
  return normalizedBase;
}

export function buildApiUrl(path: string) {
  const base = getApiBaseUrl();
  if (!base) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL is required');
  }
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

export const API_BASE_URL = normalizedBase;
