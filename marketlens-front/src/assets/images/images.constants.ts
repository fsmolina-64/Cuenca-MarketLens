/**
 * Rutas de imágenes del frontend Cuenca MarketLens.
 * Los archivos ya están colocados en esta carpeta (src/assets/images/).
 *
 * Archivos preparados para uso en las pantallas del geoportal.
 *
 * Uso en componentes Angular:
 *
 * import { IMAGES } from './assets/images/images.constants';
 *
 * <img [src]="IMAGES.logoPrincipal" alt="Cuenca MarketLens">
 * <img [src]="IMAGES.portadaFacebook" alt="Portada Cuenca MarketLens">
 * <img [src]="IMAGES.fotoPerfil" alt="Foto de perfil">
 */
export const IMAGES = {
  logoPrincipal: 'assets/images/marketlens-logo.png',
  portadaFacebook: 'assets/images/marketlens-cover.png',
  fotoPerfil: 'assets/images/marketlens-mark.png',
} as const;

export type ImageKey = keyof typeof IMAGES;
