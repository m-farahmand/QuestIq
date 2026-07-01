import { createHash } from 'crypto';

export function contentHash(title: string, tags: string[]): string {
  return createHash('sha256')
    .update(`${title}:${tags.sort().join(',')}`)
    .digest('hex');
}

export function hasExamples(text: string): boolean {
  const patterns = [
    /\bfor example\b/i,
    /\be\.g\.\b/i,
    /\bi\.e\.\b/i,
    /\bsuch as\b/i,
    /example:/i,
    /"[^"]{10,}"/,
    /'[^']{10,}'/,
  ];
  return patterns.some((p) => p.test(text));
}

export function clarityScore(text: string): number {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length === 0) return 0;

  const avgLength =
    sentences.reduce((sum, s) => sum + s.trim().split(/\s+/).length, 0) /
    sentences.length;

  if (avgLength >= 8 && avgLength <= 25) return 10;
  if (avgLength >= 5 && avgLength <= 35) return 5;
  return 2;
}

export function startOfDayUTC(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function escapeMarkdownV2(text: string): string {
  return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
