export function formatDate(epoch: number): string {
  return new Date(epoch).toISOString().slice(0, 10);
}

export function formatRange(start: number, end: number): string {
  return `${formatDate(start)} → ${formatDate(end)}`;
}
