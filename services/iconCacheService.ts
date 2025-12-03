

import AsyncStorage from '@react-native-async-storage/async-storage';

const ICON_CACHE_KEY = '@GenTracker:iconCache';
const CACHE_VERSION = '1.0';
const CACHE_VERSION_KEY = '@GenTracker:iconCacheVersion';

interface IconCacheData {
  iconFamily: string;
  iconName: string;
  timestamp: number;
}

class IconCacheService {
  private cache: Map<string, IconCacheData> = new Map();
  private initialized = false;
  private maxCacheSize = 200;
  private cacheExpiry = 7 * 24 * 60 * 60 * 1000;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {

      const cachedVersion = await AsyncStorage.getItem(CACHE_VERSION_KEY);
      if (cachedVersion !== CACHE_VERSION) {

        await this.clearCache();
        await AsyncStorage.setItem(CACHE_VERSION_KEY, CACHE_VERSION);
      }

      const cachedData = await AsyncStorage.getItem(ICON_CACHE_KEY);
      if (cachedData) {
        const parsed = JSON.parse(cachedData);
        this.cache = new Map(Object.entries(parsed));

        const now = Date.now();
        for (const [key, value] of this.cache.entries()) {
          if (now - (value as IconCacheData).timestamp > this.cacheExpiry) {
            this.cache.delete(key);
          }
        }
      }

      this.initialized = true;
    } catch (error) {
      console.error('Erro ao inicializar cache de ícones:', error);
      this.initialized = true;
    }
  }

  private getCacheKey(iconFamily: string, iconName: string): string {
    return `${iconFamily}:${iconName}`;
  }

  async cacheIcon(iconFamily: string, iconName: string): Promise<void> {
    if (!this.initialized) await this.initialize();

    const key = this.getCacheKey(iconFamily, iconName);
    const cacheData: IconCacheData = {
      iconFamily,
      iconName,
      timestamp: Date.now(),
    };

    this.cache.set(key, cacheData);

    if (this.cache.size > this.maxCacheSize) {

      const oldestKey = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
      this.cache.delete(oldestKey);
    }

    this.debouncedSave();
  }

  async isIconCached(iconFamily: string, iconName: string): Promise<boolean> {
    if (!this.initialized) await this.initialize();

    const key = this.getCacheKey(iconFamily, iconName);
    return this.cache.has(key);
  }

  async getCachedIcons(): Promise<IconCacheData[]> {
    if (!this.initialized) await this.initialize();

    return Array.from(this.cache.values());
  }

  async clearCache(): Promise<void> {
    this.cache.clear();
    await AsyncStorage.removeItem(ICON_CACHE_KEY);
  }

  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private debouncedSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }

    this.saveTimeout = setTimeout(async () => {
      try {
        const cacheObject = Object.fromEntries(this.cache);
        await AsyncStorage.setItem(ICON_CACHE_KEY, JSON.stringify(cacheObject));
      } catch (error) {
        console.error('Erro ao salvar cache de ícones:', error);
      }
    }, 1000);
  }

  async preloadCommonIcons(icons: { iconFamily: string; iconName: string }[]): Promise<void> {
    if (!this.initialized) await this.initialize();

    for (const icon of icons) {
      await this.cacheIcon(icon.iconFamily, icon.iconName);
    }
  }
}

export default new IconCacheService();
