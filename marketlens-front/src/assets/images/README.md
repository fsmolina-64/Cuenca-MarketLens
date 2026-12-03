# Imágenes del frontend - Cuenca MarketLens

Los siguientes archivos ya están colocados en esta carpeta:

| Archivo | Constante TypeScript | Uso sugerido |
|---------|---------------------|--------------|
| `marketlens-logo.png` | `IMAGES.logoPrincipal` | Logo principal en headers y pie de página |
| `marketlens-cover.png` | `IMAGES.portadaFacebook` | Portada de landing y pantallas de acceso |
| `marketlens-mark.png` | `IMAGES.fotoPerfil` | Isotipo y favicon |

## Cómo usarlas en un componente Angular

```typescript
import { IMAGES } from './assets/images/images.constants';

export class MiComponente {
  readonly logo = IMAGES.logoPrincipal;
  readonly portada = IMAGES.portadaFacebook;
  readonly perfil = IMAGES.fotoPerfil;
}
```

```html
<!-- En tu template HTML -->
<img [src]="IMAGES.logoPrincipal" alt="Cuenca MarketLens">
<img [src]="IMAGES.portadaFacebook" alt="Portada El Cebollar">
<img [src]="IMAGES.fotoPerfil" alt="Foto de perfil del usuario">
```

> Las rutas apuntan a `assets/images/` porque Angular copia esa carpeta al output del build gracias a la entrada en `angular.json`:
> ```json
> { "glob": "**/*", "input": "src/assets" }
> ```
