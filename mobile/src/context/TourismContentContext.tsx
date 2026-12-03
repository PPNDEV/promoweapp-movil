import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onValue, ref } from 'firebase/database';
import { rtdb } from '../services/firebase';
import { HeroSlide, moduleOrder, TourismItem, TourismModuleKey } from '../services/tourismContent';
import { normalizePublicCatalog, normalizePublicHero } from '../services/webContracts';
import { usePreferences } from './PreferencesContext';

const CACHE_KEY = '@promoweapp_public_catalog_v2';
type Catalog = Record<string, unknown>;
type TourismContentState = {
  items: TourismItem[];
  loading: boolean;
  fromCache: boolean;
  refreshToken: number;
  heroSlides: HeroSlide[];
  byType: Record<TourismModuleKey, TourismItem[]>;
  findItem: (type: TourismModuleKey, id: string) => TourismItem | undefined;
  findById: (id: string) => TourismItem | undefined;
};
const TourismContentContext = createContext<TourismContentState | null>(null);

export function useTourismContent() {
  const value = useContext(TourismContentContext);
  if (!value) throw new Error('TourismContentProvider is required');
  return value;
}

export function TourismContentProvider({ children }: React.PropsWithChildren) {
  const { language } = usePreferences();
  const [catalog, setCatalog] = useState<Catalog>({});
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let mounted = true;
    let receivedLive = false;
    AsyncStorage.getItem(CACHE_KEY).then((stored) => {
      if (mounted && !receivedLive && stored) {
        setCatalog(JSON.parse(stored));
        setFromCache(true);
        setLoading(false);
      }
    }).catch(() => undefined);
    const timeout = setTimeout(() => setLoading(false), 8000);
    const unsubscribe = onValue(ref(rtdb, 'content'), (snapshot) => {
      receivedLive = true;
      const value = (snapshot.val() || {}) as Catalog;
      setCatalog(value);
      setFromCache(false);
      setLoading(false);
      setRefreshToken((version) => version + 1);
      void AsyncStorage.setItem(CACHE_KEY, JSON.stringify(value)).catch(() => undefined);
    }, () => setLoading(false));
    return () => {
      mounted = false;
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  const value = useMemo<TourismContentState>(() => {
    const items = normalizePublicCatalog(catalog, language);
    const byType = Object.fromEntries(moduleOrder.map((type) =>
      [type, items.filter((item) => item.type === type)])) as TourismContentState['byType'];
    return {
      items, byType, loading, fromCache, refreshToken,
      heroSlides: normalizePublicHero(catalog, language),
      findItem: (type, id) => byType[type]?.find((item) => item.id === id),
      findById: (id) => {
        const matches = items.filter((item) => item.id === id);
        return matches.length === 1 ? matches[0] : undefined;
      },
    };
  }, [catalog, language, loading, fromCache, refreshToken]);

  return <TourismContentContext.Provider value={value}>{children}</TourismContentContext.Provider>;
}
