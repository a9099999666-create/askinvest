const DANGEROUS_TAGS =
  /<\/?(script|iframe|object|embed|link|meta|style|form|input|textarea|svg|math|base|video|audio|source)[^>]*>/gi;
const EVENT_ATTR = /\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_URL = /\s(href|src|xlink:href|action)\s*=\s*(['"]?)\s*javascript:[^'"\s>]*/gi;

export function sanitizeContactsHtml(input: string) {
  return String(input || "")
    .slice(0, 8000)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DANGEROUS_TAGS, "")
    .replace(EVENT_ATTR, "")
    .replace(JS_URL, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

export function safeTelHref(phone: string): string | null {
  const compact = phone.replace(/[^\d+]/g, "");
  if (!/^\+?\d{5,20}$/.test(compact)) return null;
  return `tel:${compact}`;
}
