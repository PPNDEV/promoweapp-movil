import React from 'react';
import type { TourismItem } from '../../services/tourismContent';
import TileMap from './TileMap';

type Coordinates = { latitude: number; longitude: number };
export type MapRegion = Coordinates & { latitudeDelta: number; longitudeDelta: number };

export type MapSurfaceProps = {
  region: MapRegion;
  position?: Coordinates;
  items: Array<TourismItem & Coordinates>;
  showsUserLocation: boolean;
  onRegionChange: (region: MapRegion) => void;
  onSelect: (item: TourismItem) => void;
};

export default function MapSurface({ region, position, items, onSelect }: MapSurfaceProps) {
  return <TileMap center={region} position={position} items={items} onSelect={onSelect} />;
}
