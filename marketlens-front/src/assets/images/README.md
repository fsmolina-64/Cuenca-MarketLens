# Imágenes del frontend - Cuenca MarketLens

Los siguientes archivos ya están colocados en esta carpeta:

| Archivo | Constante TypeScript | Uso sugerido |
|---------|---------------------|--------------|
| `Logo principal@1x.png` | `IMAGES.logoPrincipal` | Logo principal en headers y pie de página |
| `Portada Facebook@1x.png` | `IMAGES.portadaFacebook` | Portada de landing y pantallas de acceso |
| `Foto de perfil@1x.png` | `IMAGES.fotoPerfil` | Isotipo y favicon |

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
