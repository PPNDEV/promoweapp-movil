import { moduleConfigs, type TourismModuleKey } from '../../services/tourismContent';
import { listingNodes } from '../../services/offlineSync';

export const categories = Object.keys(listingNodes);
const moduleByCategory: Record<string, TourismModuleKey> = {
  'Gastronomía': 'gastronomia',
  Hospedaje: 'hospedajes',
  Actividades: 'actividades',
  Transporte: 'cooperativas',
  Eventos: 'eventos',
  'Flora y fauna': 'floraFauna',
};

export function categoryAppearance(category: string) {
  const module = moduleByCategory[category];
  return module ? moduleConfigs[module] : undefined;
}
