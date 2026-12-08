const cloudfrontDomain = process.env.NEXT_PUBLIC_CLOUDFRONT_DOMAIN;

export function formatDate(epoch: number): string {
  return new Date(epoch).toISOString().slice(0, 10);
}

export function formatRange(start: number, end: number): string {
  return `${formatDate(start)} → ${formatDate(end)}`;
}

/** Public URL for a tool image, served from CloudFront. Null when unset. */
export function imageUrl(key: string | null | undefined): string | null {
  if (!key || !cloudfrontDomain) {
    return null;
  }
  return `https://${cloudfrontDomain}/${key}`;
}
