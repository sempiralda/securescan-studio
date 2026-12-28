# SecureScan Vision 3D
Demostrador comercial independiente de seguridad visual, basado en SecureScan Ultimate. No es un producto oficial ni conectado a Verisure, una CRA o una alarma real.

## Publicación en GitHub Pages
1. Descomprime el ZIP en la raíz de tu repositorio (index.html debe estar en la raíz).
2. Sube todos los archivos, incluyendo .nojekyll, y confirma los cambios en main.
3. En Settings > Pages, elige Deploy from a branch, main, /(root), Save.
4. Abre la URL que aparece al finalizar el despliegue. No se requiere backend ni build.
5. Si venías de otra versión, vuelve a cargar la página; si persiste una versión antigua, borra la caché del sitio.

## Uso
- Carga una plantilla ficticia o añade estancias y ajusta dimensiones y coordenadas. Las coordenadas X/Y están en metros; selecciona una estancia para editarla. Ajusta manualmente accesos y contactos.
- Genera una propuesta orientativa basada en reglas y comprueba su configuración. El porcentaje cuenta necesidades declaradas cubiertas por medidas propuestas, no probabilidad de seguridad, detección o protección efectiva.
- Activa el modo cliente, día/noche, recorrido automático y escenarios de apertura, detección interior, comunicación o estado normal. Los escenarios son ficticios, no certifican el comportamiento de equipos reales. No representan tiempos operativos reales.
- Edita presupuesto residencial o negocio, pago inicial, instalación, complemento, mensualidad y permanencia. Las cifras son ejemplos configurables, no tarifas oficiales. Los precios de negocio se muestran sin IVA.
- Exporta/importa el proyecto JSON, e imprime el informe desde el navegador. Los datos se almacenan localmente, sin cifrado; no uses información identificativa ni compartas planos privados.
- Abre WiFi CSI Lab: genera datos sintéticos o importa mediciones autorizadas, en CSV o JSON normalizado. El laboratorio muestra series de amplitud, número de muestras, subportadoras y desviación estándar media. No captura CSI, no escanea redes y no reconstruye viviendas a partir de WiFi. CSV importado no se presume real; JSON con origin=synthetic conserva la etiqueta sintética.

## Renderizado
WebGL mediante Three.js 0.160.1 de jsDelivr (requiere acceso a la CDN). Incluye materiales, textura procedural, luces, sombras, selección por raycasting y cámara orbital. Si no se puede cargar, utiliza el renderizador Canvas arquitectónico local. Los modelos y áreas visualizadas son ilustrativos. No hay escaneo real, IA entrenada, ni simulación física de radiofrecuencia o cobertura certificada. La PWA usa HTTPS y guarda los recursos locales; el motor WebGL externo puede no estar disponible offline.

## Formato CSI
CSV: timestamp_ms,sc_0,sc_1,... con amplitudes no negativas, tiempos crecientes y columnas constantes. JSON: {"samples":[{"timestamp_ms":0,"amplitudes":[20,22]}, ...]}. Máximo 5.000 muestras, 128 subportadoras y 8 MB. examples/csi_synthetic.json contiene una pequeña muestra ficticia. No incluir identificadores de redes ni datos personales. No se transmiten las mediciones a ningún servidor.

## Validación
Ejecuta node tests/check.mjs desde la raíz. El test no sustituye pruebas de UI ni WebGL en un dispositivo real. Consulta TESTING.md.
