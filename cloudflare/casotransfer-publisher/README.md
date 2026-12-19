# Publicador de CasoTransfer

Este Worker permite publicar directamente desde el editor de `admin.html` a la rama `main`. Los archivos y `data/casotransfer-content.json` se envían en un único commit; GitHub Pages despliega ese commit automáticamente. El token de GitHub y la contraseña de publicación solo viven como secretos de Cloudflare, nunca en el sitio.

## Configuración inicial

1. Crea un fine-grained personal access token de GitHub para `ignaciocarrillofotos-max/Ignaciocarrillo.ic` con permiso **Contents: Read and write**. No lo pongas en archivos del repositorio.
2. Desde esta carpeta, inicia sesión y crea los secretos del Worker:

   ```sh
   npx wrangler login
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put PUBLISH_PASSWORD
   ```

   Para la contraseña, genera una clave aleatoria larga con `openssl rand -base64 32` y guárdala en un gestor de contraseñas. Introducirás esa misma contraseña al publicar desde el panel.
3. Despliega el Worker:

   ```sh
   npx wrangler deploy
   ```

   Habilita `workers.dev` en Cloudflare si aún no está activo. Wrangler mostrará la URL HTTPS del Worker.
4. Copia esa URL en el valor de `casotransfer-publish-api` dentro de `admin.html`, y publica ese cambio una vez en GitHub. No pongas la contraseña ni el token en ese archivo.
5. Abre `https://ignaciocarrillo.es/admin.html#casotransferAdmin`. En CasoTransfer, introduce la contraseña de publicación y pulsa **Publicar ahora**. No hace falta descargar ni subir un ZIP para las publicaciones siguientes.

`ALLOWED_ORIGIN` y el repositorio de destino están definidos en `wrangler.toml`. Si cambia el dominio canónico, actualiza el origen y vuelve a desplegar. Los cambios del portfolio general siguen usando el flujo de exportación existente.

## Pruebas

```sh
npm test
```
