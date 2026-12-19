export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp?: number;
}

export interface LocationPermission {
  granted: boolean;
  status: 'granted' | 'denied' | 'prompt';
}

export interface GeolocationError {
  code: number;
  message: string;
}
