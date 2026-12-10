type Bucket = { count: number; start: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const LEAD_WINDOW_MS = 10 * 60 * 1000;
const MAX_LEADS = 12;

export function clientIp(req: Request) {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local"
  );
}

function hit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    buckets.set(key, { count: 1, start: now });
    return false;
  }
  bucket.count += 1;
  return bucket.count > max;
}

export function loginRateLimited(key: string) {
  return hit(key, MAX_ATTEMPTS, WINDOW_MS);
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function loginAttemptKey(req: Request, email: string) {
  return `login:${clientIp(req)}:${email.toLowerCase()}`;
}

export function leadRateLimited(req: Request) {
  return hit(`lead:${clientIp(req)}`, MAX_LEADS, LEAD_WINDOW_MS);
}
