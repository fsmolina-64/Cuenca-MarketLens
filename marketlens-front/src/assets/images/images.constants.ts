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
  logoPrincipal: 'assets/images/Logo%20principal%401x.png',
  navbarImagen: 'assets/images/navbarimagen.webp',
  portadaFacebook: 'assets/images/Portada%20Facebook%401x.png',
  fotoPerfil: 'assets/images/Foto%20de%20perfil%401x.png',
} as const;

export type ImageKey = keyof typeof IMAGES;
