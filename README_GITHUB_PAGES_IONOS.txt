# Ignacio Carrillo — Web final / GitHub Pages + IONOS

## Estructura limpia
- `index.html` y `galeria.html` en la raíz.
- `assets/`: solo CSS/JS comunes de la versión actual.
- `GALERIA/`: páginas y scripts de las galerías.
- `FOTOSVIDEOS/`: fotografías, vídeos y logotipos originales.
- `musica/`: archivo de audio original conservado.
- `CNAME`: dominio `ignaciocarrillo.es`.

Se han retirado únicamente archivos antiguos de CSS/JS y documentación que ya no utiliza ninguna página. No se ha eliminado ninguna fotografía, vídeo, audio ni logotipo.

## GitHub Pages
Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## IONOS
El dominio debe apuntar a GitHub Pages y GitHub Pages debe tener configurado el dominio personalizado `ignaciocarrillo.es`.

## Panel de edición
- Accede a `admin.html` desde el pie del sitio o directamente a `/admin.html`.
- El panel permite cambiar la portada y textos de secciones, y añadir, editar o quitar colaboraciones, galerías, servicios y formas de contacto.
- La sección CasoTransfer muestra el uso web desde iPhone/Android, la descarga Android y el portal para PC. Sus textos y enlaces editables permanecen desactivados hasta añadir los enlaces HTTPS oficiales.
- La presentación detallada del prototipo está en `casotransfer.html`; incluye su estado, objetivos, visión y calendario previsto. Usa una ilustración conceptual propia, no una captura de la app.
- El acceso web y el portal para PC apuntan a `https://casotransfer.ignaciocarrillo.es/`; la descarga Android permanece como próximamente y no se presenta una fecha de lanzamiento comercial.
- Puedes cargar imágenes o vídeos desde el dispositivo. Para añadir/quitar medios dentro de un álbum, abre el álbum en modo edición desde el panel.
- Pulsa "Guardar cambios" y "Ver cambios" para revisar el resultado. "Exportar copia" crea un JSON con el contenido y los archivos cargados; "Importar copia" lo restaura.
- La web es estática: los cambios se guardan localmente y no se publican automáticamente. Para hacerlos públicos hay que aplicarlos al repositorio y desplegar GitHub Pages. Una galería nueva también necesita una página de álbum válida en `GALERIA/`.
