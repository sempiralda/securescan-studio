# SecureScan Studio
Prototipo independiente de auditoría visual y propuesta comercial. No afiliado a Verisure.
## Publicación
Subir todos los archivos de esta carpeta a la raíz de un repositorio GitHub. Settings > Pages > Deploy from a branch > main / (root) > Save.
## Uso
Añadir estancias, indicar accesos, guardar situación inicial, generar propuesta y ajustar dispositivos. Abrir modo cliente o imprimir informe. Exportar JSON para guardar una copia; importar para recuperar el proyecto.
## Límites
El visor usa proyección 3D esquemática en Canvas, distribución automática de habitaciones y reglas orientativas. No representa mediciones reales, cobertura certificada ni IA entrenada. Precios editables de ejemplo. Validar siempre sobre el terreno. Los datos se guardan en el navegador sin cifrado; usar datos ficticios en demostraciones y evitar compartir planos privados. PWA offline tras una primera carga HTTPS correcta; instalación depende del navegador.

## Vision
Nuevo render arquitectónico por proyección 3D en Canvas, mobiliario procedural, materiales, cuadrícula, iluminación estilizada, modo noche y recorrido automático. No es WebGL ni un gemelo medido; las zonas son ilustrativas. No introducir datos identificativos en dispositivos compartidos. El despliegue no requiere servidor ni dependencias. El modo offline requiere una primera visita HTTPS exitosa.

## Ultimate: motor WebGL
Carga Three.js 0.160.1 desde jsDelivr. Necesita conexión para la primera carga del motor y un navegador compatible con WebGL; si falla conserva el visor Canvas anterior. No se garantiza el motor WebGL offline. Los modelos son procedurales, no fotorrealistas ni escaneos reales. La selección de estancia en modo WebGL se realiza desde la lista. Las coberturas son ilustrativas. No introducir datos identificativos de clientes en demostraciones públicas. Publicar los archivos en la raíz de GitHub Pages.
