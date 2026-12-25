import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Brand, Category, HeroSlide, Product, SiteSettings, SupabaseConfig } from '../types';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_SITE_SETTINGS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from '../lib/seedData';
import { getActiveSupabaseConfig, getSupabaseClient } from '../lib/supabaseClient';

interface StoreContextValue {
  settings: SiteSettings;
  heroSlides: HeroSlide[];
  categories: Category[];
  brands: Brand[];
  products: Product[];
  loading: boolean;
  isLiveDatabase: boolean;
  dbConfig: SupabaseConfig;
  refreshData: () => Promise<void>;
  reconfigureDatabase: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [dbVersion, setDbVersion] = useState(0);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(SEED_BRANDS);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [loading, setLoading] = useState(false);
  const [isLiveDatabase, setIsLiveDatabase] = useState(false);

  const dbConfig = useMemo(() => {
    void dbVersion;
    return getActiveSupabaseConfig();
  }, [dbVersion]);

  const pingKeepAlive = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;
    try {
      // Lightweight single-row read to keep free-tier Supabase active
      await client.from('keep_alive').select('id').limit(1);
    } catch {
      // Non-blocking background ping
    }
  }, []);

  const refreshData = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSettings(DEFAULT_SITE_SETTINGS);
      setCategories(SEED_CATEGORIES);
      setBrands(SEED_BRANDS);
      setProducts(SEED_PRODUCTS);
      setIsLiveDatabase(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [settingsRes, categoriesRes, brandsRes, productsRes] = await Promise.all([
        client.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        client.from('categories').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
        client.from('brands').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
        client.from('products').select('*').order('is_featured', { ascending: false }).order('created_at', { ascending: false }),
      ]);

      const connectedOk =
        !settingsRes.error && !categoriesRes.error && !brandsRes.error && !productsRes.error;

      if (connectedOk) {
        setIsLiveDatabase(true);
        if (settingsRes.data) {
          setSettings(settingsRes.data as SiteSettings);
        } else {
          setSettings(DEFAULT_SITE_SETTINGS);
        }
        setCategories(
          categoriesRes.data && categoriesRes.data.length > 0
            ? (categoriesRes.data as Category[])
            : []
        );
        setBrands(
          brandsRes.data && brandsRes.data.length > 0 ? (brandsRes.data as Brand[]) : []
        );
        setProducts((productsRes.data as Product[]) || []);
      } else {
        // Tables not yet initialized; keep site cleanly populated with sample data
        setIsLiveDatabase(false);
        setSettings(DEFAULT_SITE_SETTINGS);
        setCategories(SEED_CATEGORIES);
        setBrands(SEED_BRANDS);
        setProducts(SEED_PRODUCTS);
      }
    } catch {
      setIsLiveDatabase(false);
      setSettings(DEFAULT_SITE_SETTINGS);
      setCategories(SEED_CATEGORIES);
      setBrands(SEED_BRANDS);
      setProducts(SEED_PRODUCTS);
    } finally {
      setLoading(false);
    }
  }, []);

  const reconfigureDatabase = useCallback(() => {
    setDbVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    void refreshData();
    void pingKeepAlive();

    // Also ping twice daily (every 6 hours) while any browser tab stays open
    const intervalId = window.setInterval(() => {
      void pingKeepAlive();
    }, 6 * 60 * 60 * 1000);

    return () => window.clearInterval(intervalId);
  }, [dbVersion, refreshData, pingKeepAlive]);

  const heroSlides = useMemo<HeroSlide[]>(() => {
    if (Array.isArray(settings.hero_slides) && settings.hero_slides.length > 0) {
      return DEFAULT_HERO_SLIDES.map((fallback, idx) => {
        const saved = settings.hero_slides?.[idx];
        if (!saved) return fallback;
        return {
          id: saved.id || fallback.id,
          label: saved.label?.trim() || fallback.label,
          detail: saved.detail?.trim() || fallback.detail,
          image_url: saved.image_url?.trim() || fallback.image_url,
          image_path: saved.image_path,
        };
      });
    }
    return DEFAULT_HERO_SLIDES;
  }, [settings.hero_slides]);

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      heroSlides,
      categories,
      brands,
      products,
      loading,
      isLiveDatabase,
      dbConfig,
      refreshData,
      reconfigureDatabase,
    }),
    [settings, heroSlides, categories, brands, products, loading, isLiveDatabase, dbConfig, refreshData, reconfigureDatabase]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
