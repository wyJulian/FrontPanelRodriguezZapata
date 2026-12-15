import { InjectionToken } from '@angular/core';

const DEV_SERVER_PORT = '4200';

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => (location.port === DEV_SERVER_PORT ? 'http://localhost:5137/api' : '/api'),
});
