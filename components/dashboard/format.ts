const cloudfrontDomain = process.env.NEXT_PUBLIC_CLOUDFRONT_DOMAIN;

/**
 * Dates read as `12 Jun 2026` in the user's own locale and timezone
 * (DESIGN_SYSTEM.md §9). `toISOString()` is deliberately avoided: it formats in
 * UTC and shifts the day for anyone west of Greenwich.
 */
export function formatDate(
  epoch: number,
  locale?: string,
  timeZone?: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(epoch);
}

export function formatRange(
  start: number,
  end: number,
  locale?: string,
  timeZone?: string,
): string {
  return `${formatDate(start, locale, timeZone)} → ${formatDate(end, locale, timeZone)}`;
}

/** Human-readable relative time, e.g. "2 days ago", "just now". */
export function formatRelative(epoch: number): string {
  const now = Date.now();
  const diff = now - epoch;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 10) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return formatDate(epoch);
}

/** Public URL for a tool image, served from CloudFront. Null when unset. */
export function imageUrl(key: string | null | undefined): string | null {
  if (!key || !cloudfrontDomain) {
    return null;
  }
  return `https://${cloudfrontDomain}/${key}`;
}
