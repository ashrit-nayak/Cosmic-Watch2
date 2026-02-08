const CACHE_TTL_MS =
  (parseInt(process.env.CACHE_TTL_SEC ?? "3600", 10) || 3600) * 1000;

interface CacheEntry<T> {
  data: T;
  expires: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export function get<T>(key: string): T | null {
  const entry = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
}

export function set<T>(key: string, data: T): void {
  memoryCache.set(key, {
    data,
    expires: Date.now() + CACHE_TTL_MS,
  });
}

export function cacheKey(sstr: string, options: string): string {
  return `sbdb:${sstr}:${options}`;
}
