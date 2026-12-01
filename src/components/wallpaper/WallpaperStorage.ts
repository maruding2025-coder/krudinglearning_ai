import { WallpaperConfig, WallpaperItem } from '../../types';

const CONFIG_KEY = 'kruding_wallpaper_config_v1';
const DB_NAME = 'kruding_wallpaper_idb';
const STORE_NAME = 'uploaded_wallpapers';

function makeSvgWallpaper(bg1: string, bg2: string, bg3: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
    <defs>
      <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="52%" stop-color="${bg2}"/>
        <stop offset="100%" stop-color="${bg3}"/>
      </linearGradient>
      <radialGradient id="r1" cx="25%" cy="30%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="r2" cx="78%" cy="72%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#g1)"/>
    <rect width="1600" height="900" fill="url(#r1)"/>
    <rect width="1600" height="900" fill="url(#r2)"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const BUILTIN_WALLPAPERS: WallpaperItem[] = [
  {
    id: 'wp_aurora_glass',
    name: 'Aurora Liquid Glass',
    category: 'Aurora',
    url: '/src/assets/images/wallpaper_aurora_glass_1796093390770.jpg',
    accentColor: '#0ea5e9',
    tone: 'dark',
    allowDownload: true,
  },
  {
    id: 'wp_macos_mountains',
    name: 'macOS Sunrise Peaks',
    category: 'Mountains',
    url: '/src/assets/images/wallpaper_macos_mountains_1796093390757.jpg',
    accentColor: '#f59e0b',
    tone: 'sunset',
    allowDownload: true,
  },
  {
    id: 'wp_space_nebula',
    name: 'Deep Space Nebula',
    category: 'Space',
    url: '/src/assets/images/wallpaper_space_nebula_1796093391191.jpg',
    accentColor: '#38bdf8',
    tone: 'dark',
    allowDownload: true,
  },
  {
    id: 'wp_ocean_liquid',
    name: 'visionOS Liquid Wave',
    category: 'Liquid',
    url: '/src/assets/images/wallpaper_ocean_liquid_1796093391623.jpg',
    accentColor: '#0284c7',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_nature_meadow',
    name: 'Morning Green Meadow',
    category: 'Nature',
    url: '/src/assets/images/wallpaper_nature_meadow_1796093392127.jpg',
    accentColor: '#16a34a',
    tone: 'nature',
    allowDownload: true,
  },
  {
    id: 'wp_apple_light',
    name: 'Apple Studio Pearl',
    category: 'Apple Style',
    url: makeSvgWallpaper('#f0f9ff', '#e0f2fe', '#bae6fd', '#38bdf8'),
    accentColor: '#0284c7',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_macos_sonoma',
    name: 'macOS Coastal Mist',
    category: 'macOS Inspired',
    url: makeSvgWallpaper('#0f172a', '#1e3a8a', '#0284c7', '#22d3ee'),
    accentColor: '#0ea5e9',
    tone: 'dark',
    allowDownload: true,
  },
  {
    id: 'wp_ios_bloom',
    name: 'iOS Daylight Silk',
    category: 'iOS Inspired',
    url: makeSvgWallpaper('#fff7ed', '#ffedd5', '#fed7aa', '#fb923c'),
    accentColor: '#ea580c',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_ocean_deep',
    name: 'Cerulean Ocean Calm',
    category: 'Ocean',
    url: makeSvgWallpaper('#0c4a6e', '#0369a1', '#0ea5e9', '#67e8f9'),
    accentColor: '#0284c7',
    tone: 'nature',
    allowDownload: true,
  },
  {
    id: 'wp_abstract_prism',
    name: 'Abstract Glass Prism',
    category: 'Abstract',
    url: makeSvgWallpaper('#eef2ff', '#e0e7ff', '#c7d2fe', '#6366f1'),
    accentColor: '#4f46e5',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_neon_horizon',
    name: 'Neon Horizon Glow',
    category: 'Neon',
    url: makeSvgWallpaper('#090d16', '#1e1b4b', '#312e81', '#06b6d4'),
    accentColor: '#06b6d4',
    tone: 'dark',
    allowDownload: true,
  },
  {
    id: 'wp_cyberpunk_grid',
    name: 'Cyberpunk Twilight',
    category: 'Cyberpunk',
    url: makeSvgWallpaper('#111827', '#3b0764', '#be185d', '#f43f5e'),
    accentColor: '#e11d48',
    tone: 'sunset',
    allowDownload: true,
  },
  {
    id: 'wp_ai_generated',
    name: 'AI Neural Dawn',
    category: 'AI Generated',
    url: makeSvgWallpaper('#ecfeff', '#cffafe', '#a5f3fc', '#0d9488'),
    accentColor: '#0d9488',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_minimal_sand',
    name: 'Minimalist Linen',
    category: 'Minimal',
    url: makeSvgWallpaper('#f8fafc', '#f1f5f9', '#e2e8f0', '#94a3b8'),
    accentColor: '#334155',
    tone: 'light',
    allowDownload: true,
  },
  {
    id: 'wp_dark_obsidian',
    name: 'Obsidian Slate',
    category: 'Dark Wallpaper',
    url: makeSvgWallpaper('#020617', '#0f172a', '#1e293b', '#38bdf8'),
    accentColor: '#38bdf8',
    tone: 'dark',
    allowDownload: true,
  },
  {
    id: 'wp_light_cloud',
    name: 'Daylight Cloud',
    category: 'Light Wallpaper',
    url: makeSvgWallpaper('#ffffff', '#f0f9ff', '#e0f2fe', '#0ea5e9'),
    accentColor: '#0284c7',
    tone: 'light',
    allowDownload: true,
  },
];

export const DEFAULT_WALLPAPER_CONFIG: WallpaperConfig = {
  currentWallpaperId: 'wp_ocean_liquid',
  favorites: ['wp_ocean_liquid', 'wp_aurora_glass', 'wp_macos_mountains'],
  history: ['wp_ocean_liquid'],
  autoChangeEnabled: false,
  autoChangeInterval: '5m',
  timeBasedEnabled: false,
  randomMode: false,
  transitionType: 'crossfade',
  blurAmount: 4,
  brightness: 100,
  overlayOpacity: 12,
  dynamicThemeMatching: true,
  applyUploadedAutomatically: true,
};

export function loadWallpaperConfig(): WallpaperConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_WALLPAPER_CONFIG;
    return { ...DEFAULT_WALLPAPER_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WALLPAPER_CONFIG;
  }
}

export function saveWallpaperConfig(config: WallpaperConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.warn('Unable to save wallpaper config:', e);
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadUploadedWallpapers(): Promise<WallpaperItem[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as WallpaperItem[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveUploadedWallpaper(item: WallpaperItem): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(new Error('พื้นที่จัดเก็บในเบราว์เซอร์ไม่เพียงพอ กรุณาลบภาพเก่าหรือลดขนาดไฟล์'));
  });
}

export async function deleteUploadedWallpaper(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
