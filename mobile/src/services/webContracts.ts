// El cliente Expo y la página web usan la misma adaptación del catálogo.
import { dedupeHeroSlides, normalizeContentNode, normalizeHeroSlides } from '../../../src/utils/contentNormalizer';
import { createContentSlug } from '../../../src/utils/contentDetails';
import { moduleOrder, normalizeHeroSlide, normalizeTourismItem, type TourismModuleKey } from './tourismContent';

export function normalizePublicCatalog(value: Record<string, unknown>, language: string) {
  const listings = (value.listings || {}) as Record<string, unknown>;
  const normalize = normalizeContentNode as (node: unknown, type: string, listings: unknown, language: string) => Record<string, unknown>[];
  return moduleOrder.flatMap((type) =>
    normalize(value[type], type, listings[type], language)
      .map((record, index) => normalizeTourismItem(type, record, index)));
}

export function normalizePublicHero(value: Record<string, unknown>, language: string) {
  const hero = [...normalizeHeroSlides(value.heroSlides, language), ...normalizeHeroSlides(value.portada, language)];
  return dedupeHeroSlides(hero).map(normalizeHeroSlide);
}

export function matchesWebSlug(type: TourismModuleKey, raw: Record<string, unknown>, title: string, slug: string) {
  const expected = createContentSlug(raw, title, `${type}-${raw.origin || 'editorial'}`);
  return expected === slug || expected.split('-').pop() === slug.split('-').pop();
}
