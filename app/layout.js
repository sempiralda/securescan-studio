import './globals.css';

export const metadata = {
  title: 'SecureScan — MVP',
  description: 'Gemelo digital para vender, diseñar e instalar sistemas de alarma: plano 2D, 3D interactivo, recomendación de dispositivos y presupuesto automático.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
