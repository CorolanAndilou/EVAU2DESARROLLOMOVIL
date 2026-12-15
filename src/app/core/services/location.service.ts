
import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';

/**
 * Estructura de la ubicación de una tarea.
 */
export interface TaskLocation {
  latitude: number;
  longitude: number;
  city?: string;
}

@Injectable({
  providedIn: 'root',
})
export class LocationService {

  // Evita consultar repetidamente las mismas coordenadas.
  private readonly cityCache = new Map<string, string | undefined>();

  // Controla el intervalo entre consultas a Nominatim.
  private lastRequestAt = 0;

  /**
   * Obtiene la ubicación actual del dispositivo.
   *
   * Si no puede obtenerla, devuelve null para permitir
   * guardar la tarea igualmente.
   */
  async getCurrentLocation(): Promise<TaskLocation | null> {
    try {
      let permissions = await Geolocation.checkPermissions();

      console.log('Permisos de ubicación:', permissions);

      if (
        permissions.location !== 'granted' &&
        permissions.coarseLocation !== 'granted'
      ) {
        permissions = await Geolocation.requestPermissions();
      }

      if (
        permissions.location !== 'granted' &&
        permissions.coarseLocation !== 'granted'
      ) {
        console.warn('Permisos de ubicación no concedidos.');
        return null;
      }

      console.log('Solicitando coordenadas...');

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 30000,
        maximumAge: 60000,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      console.log('Ubicación obtenida:', latitude, longitude);

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        console.warn('Las coordenadas obtenidas no son válidas.');
        return null;
      }

      // La consulta de ciudad es opcional.
      // Si falla, las coordenadas se conservan igualmente.
      const city = await this.getCityFromCoordinates(
        latitude,
        longitude,
      );

      return {
        latitude,
        longitude,
        city,
      };

    } catch (error) {
      console.error('Error al obtener la ubicación:', error);
      return null;
    }
  }

  /**
   * Obtiene el nombre de la ciudad mediante Nominatim.
   */
  private async getCityFromCoordinates(
    latitude: number,
    longitude: number,
  ): Promise<string | undefined> {

    const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;

    if (this.cityCache.has(cacheKey)) {
      return this.cityCache.get(cacheKey);
    }

    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(latitude),
      lon: String(longitude),
      zoom: '10',
      addressdetails: '1',
      'accept-language': 'es',
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      // Nominatim establece un máximo de una solicitud por segundo.
      const elapsed = Date.now() - this.lastRequestAt;

      if (elapsed < 1000) {
        await new Promise(resolve =>
          setTimeout(resolve, 1000 - elapsed),
        );
      }

      this.lastRequestAt = Date.now();

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        console.warn('No fue posible consultar la ciudad.');
        return undefined;
      }

      const data = await response.json() as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
        };
      };

      const address = data.address;

      const city =
        address?.city ??
        address?.town ??
        address?.village ??
        address?.municipality;

      const result =
        typeof city === 'string' && city.trim()
          ? city.trim()
          : undefined;

      this.cityCache.set(cacheKey, result);

      console.log('Ciudad identificada:', result ?? 'Desconocida');

      return result;

    } catch (error) {
      console.warn(
        'No se pudo identificar la ciudad. Se conservarán las coordenadas.',
        error,
      );

      return undefined;

    } finally {
      clearTimeout(timeout);
    }
  }
}
