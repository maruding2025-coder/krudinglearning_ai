import { AutoChangeInterval, WallpaperConfig, WallpaperItem } from '../../types';

export function intervalToMs(interval: AutoChangeInterval): number | null {
  switch (interval) {
    case '5s':
      return 5_000;
    case '15s':
      return 15_000;
    case '30s':
      return 30_000;
    case '1m':
      return 60_000;
    case '5m':
      return 5 * 60_000;
    case '15m':
      return 15 * 60_000;
    case '30m':
      return 30 * 60_000;
    case '1h':
      return 60 * 60_000;
    case '6h':
      return 6 * 60 * 60_000;
    case '12h':
      return 12 * 60 * 60_000;
    case 'daily':
      return 24 * 60 * 60_000;
    default:
      return null;
  }
}

export function getTimePeriodTone(hour: number): {
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  labelTh: string;
  tone: 'light' | 'nature' | 'sunset' | 'dark';
} {
  if (hour >= 6 && hour < 12) {
    return { period: 'Morning', labelTh: 'เช้า (06:00–11:59) โทนสว่างสดใส', tone: 'light' };
  }
  if (hour >= 12 && hour < 17) {
    return { period: 'Afternoon', labelTh: 'บ่าย (12:00–16:59) โทนธรรมชาติ', tone: 'nature' };
  }
  if (hour >= 17 && hour < 19) {
    return { period: 'Evening', labelTh: 'เย็น (17:00–18:59) โทนอบอุ่น Sunset', tone: 'sunset' };
  }
  return { period: 'Night', labelTh: 'กลางคืน (19:00–05:59) โทน Dark / Aurora', tone: 'dark' };
}

export function pickTimeBasedWallpaper(wallpapers: WallpaperItem[], currentId: string): WallpaperItem | null {
  const { tone } = getTimePeriodTone(new Date().getHours());
  const matching = wallpapers.filter((w) => w.tone === tone);
  if (matching.length === 0) return null;
  return matching.find((w) => w.id === currentId) || matching[0];
}

export function pickNextWallpaper(
  wallpapers: WallpaperItem[],
  config: WallpaperConfig,
  direction: 'next' | 'prev' | 'random'
): WallpaperItem | null {
  if (wallpapers.length === 0) return null;
  if (wallpapers.length === 1) return wallpapers[0];

  if (direction === 'random' || (direction === 'next' && config.randomMode)) {
    const candidates = wallpapers.filter((w) => w.id !== config.currentWallpaperId);
    const pool = candidates.length > 0 ? candidates : wallpapers;
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  const currentIdx = wallpapers.findIndex((w) => w.id === config.currentWallpaperId);
  if (direction === 'prev') {
    const prevIdx = currentIdx <= 0 ? wallpapers.length - 1 : currentIdx - 1;
    return wallpapers[prevIdx];
  }
  const nextIdx = currentIdx === -1 || currentIdx >= wallpapers.length - 1 ? 0 : currentIdx + 1;
  return wallpapers[nextIdx];
}
