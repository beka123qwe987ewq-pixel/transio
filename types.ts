export type CityId = 'bishkek' | 'kara-balta';

export interface City {
  id: CityId;
  name: string;
  center: [number, number];
  bbox: [number, number, number, number];
  zoom: number;
}

export interface TransitStop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  kind: string;
  source: 'OpenStreetMap';
}

export type TabId = 'map' | 'routes' | 'stops' | 'saved' | 'settings';
export type Language = 'ru' | 'ky' | 'en';
export type Theme = 'light' | 'dark';
