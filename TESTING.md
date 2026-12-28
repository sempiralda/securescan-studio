# Comprobaciones
Ejecutado: node tests/check.mjs (PASS). Comprobación de sintaxis de seis scripts, IDs HTML, manifiesto/caché, generación CSI, importación CSV, validación de errores, estadística y distribución automática sin colisiones.
La prueba en Chromium no pudo iniciarse porque el ejecutable del navegador no está instalado correctamente en este entorno. No se verificó la interfaz, el renderizado WebGL, el modo offline ni la instalación PWA de extremo a extremo.
## Pruebas a realizar en GitHub Pages
1. Abrir la URL y confirmar que el visor muestra la vivienda; comprobar modo WebGL si la CDN es accesible y fallback si no lo es.
2. Cargar plantilla, añadir estancia, editar tamaño y posición; comprobar rechazo de solapamiento.
3. Generar propuesta y revisar cantidades; activar y desactivar sistema virtual; ejecutar cada escenario y reiniciar.
4. Seleccionar negocio/residencial, añadir complemento, comprobar total y permanencia.
5. Exportar proyecto, crear otro, importar el anterior; comprobar geometría, dispositivos y oferta.
6. Abrir CSI Lab, generar 240 muestras sintéticas, cambiar subportadora, importar examples/csi_synthetic.json y verificar etiqueta; importar CSV válido e inválido.
7. Probar móvil, imprimir y verificar que no se exponen datos identificativos.
8. Tras primera carga HTTPS, probar sin conexión; confirmar fallback Canvas.
