/** @type {import('next').NextConfig} */
const nextConfig = {
  // La app es 100 % cliente (sin rutas API ni SSR con datos): exportación estática
  // para publicarla como sitio estático en ZCode Sites.
  output: 'export',
  // El gateway de preview envía un Host distinto: no filtrar orígenes en dev
  allowedDevOrigins: ['*'],
};

export default nextConfig;
