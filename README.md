# Sitio Web Familiar

Blog familiar con radio personalizada, galería de fotos, galería "Nuestro bebé" y panel de administración con login.

## Cómo iniciar

```bash
npm install
npm start
```

Luego abre **http://localhost:3000** en el navegador.

## Usuario inicial

- **Usuario:** admin
- **Clave:** admin123

*(cambia la clave desde el panel: elimina el usuario admin y crea uno nuevo, o edita data/users.json)*

## Pestañas

### Principal (`/`)
- **Contador de relación**: muestra Años, Meses, Días, Horas, Minutos y Segundos que llevas con tu pareja (fecha de inicio configurable en server.js, variable `RELATION_START`)
- **Radio personalizada**: sube tus canciones desde el panel (con carátula opcional) y reprodúcelas aquí (▶ ⏸ ⏮ ⏭ y modo aleatorio). La carátula se muestra en la lista y en grande al reproducir
- **Carrusel**: muestra las 6 fotos más recientes de la galería

### Galería (`/gallery`)
- Todas las fotos subidas, ordenadas de la más reciente a la más antigua. Haz clic en una foto para verla en grande.

### Nuestro bebé (`/baby`)
- Galería aparte para las fotos del bebé, con su propio formulario de subida en el panel.

### Ingresar (`/login`)
- Inicia sesión con tu usuario para acceder al panel de administración

## Panel de administración (`/admin`)

Solo con login. Permite:

1. **Subir canciones** (mp3, wav, ogg) para la radio — con carátula opcional
2. **Subir fotos** para la galería
3. **Subir fotos del bebé** para la galería "Nuestro bebé"
4. **Agregar usuarios** — solo pide **nombre de usuario** y **clave** (las claves se guardan encriptadas con bcrypt)
5. Ver y eliminar usuarios, canciones, fotos y fotos del bebé

## Datos

Todo se guarda en archivos JSON dentro de `data/`:
- `users.json` — usuarios
- `gallery.json` — fotos
- `baby.json` — fotos del bebé
- `songs.json` — canciones

Las fotos subidas van a `public/uploads/photos/`, las del bebé a `public/uploads/baby/`, las canciones a `public/uploads/songs/` y las carátulas a `public/uploads/covers/`.
