import React, { useEffect } from 'react';
import { WallpaperConfig, WallpaperItem } from '../../types';
import { WallpaperTransition } from './WallpaperTransition';
import { intervalToMs, pickNextWallpaper, pickTimeBasedWallpaper } from './WallpaperScheduler';

interface DynamicWallpaperEngineProps {
  wallpapers: WallpaperItem[];
  config: WallpaperConfig;
  onUpdateConfig: (next: Partial<WallpaperConfig>) => void;
  isDarkMode: boolean;
}

export const DynamicWallpaperEngine: React.FC<DynamicWallpaperEngineProps> = ({
  wallpapers,
  config,
  onUpdateConfig,
  isDarkMode,
}) => {
  const current =
    wallpapers.find((w) => w.id === config.currentWallpaperId) || wallpapers[0];

  // Preload next image for zero-flicker instant switch
  useEffect(() => {
    const nextItem = pickNextWallpaper(wallpapers, config, 'next');
    if (nextItem && nextItem.url && !nextItem.url.startsWith('data:')) {
      const img = new Image();
      img.src = nextItem.url;
    }
  }, [wallpapers, config.currentWallpaperId]);

  // Dynamic theme accent matching
  useEffect(() => {
    if (config.dynamicThemeMatching && current?.accentColor) {
      document.documentElement.style.setProperty('--kruding-accent', current.accentColor);
    } else {
      document.documentElement.style.setProperty('--kruding-accent', '#0284c7');
    }
  }, [config.dynamicThemeMatching, current?.accentColor]);

  // On startup switch if enabled
  useEffect(() => {
    if (config.autoChangeEnabled && config.autoChangeInterval === 'on-startup') {
      const next = pickNextWallpaper(wallpapers, config, config.randomMode ? 'random' : 'next');
      if (next && next.id !== config.currentWallpaperId) {
        onUpdateConfig({ currentWallpaperId: next.id });
      }
    }
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto change interval timer
  useEffect(() => {
    if (!config.autoChangeEnabled) return;
    const ms = intervalToMs(config.autoChangeInterval);
    if (!ms) return;
    const timer = window.setInterval(() => {
      const next = pickNextWallpaper(wallpapers, config, config.randomMode ? 'random' : 'next');
      if (next) {
        onUpdateConfig({
          currentWallpaperId: next.id,
          history: [next.id, ...config.history.filter((id) => id !== next.id)].slice(0, 15),
        });
      }
    }, ms);
    return () => window.clearInterval(timer);
  }, [config.autoChangeEnabled, config.autoChangeInterval, config.randomMode, config.currentWallpaperId, wallpapers]);

  // Time-based wallpaper scheduler
  useEffect(() => {
    if (!config.timeBasedEnabled) return;
    const syncByTime = () => {
      const chosen = pickTimeBasedWallpaper(wallpapers, config.currentWallpaperId);
      if (chosen && chosen.id !== config.currentWallpaperId) {
        onUpdateConfig({ currentWallpaperId: chosen.id });
      }
    };
    syncByTime();
    const timer = window.setInterval(syncByTime, 60_000);
    return () => window.clearInterval(timer);
  }, [config.timeBasedEnabled, wallpapers]);

  if (!current) return null;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <WallpaperTransition
        imageUrl={current.url}
        transitionType={config.transitionType}
        blurAmount={config.blurAmount}
        brightness={config.brightness}
      />
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          backgroundColor: isDarkMode
            ? `rgba(2, 6, 23, ${Math.min(0.85, (config.overlayOpacity + 30) / 100)})`
            : `rgba(248, 250, 252, ${config.overlayOpacity / 100})`,
        }}
      />
    </div>
  );
};
