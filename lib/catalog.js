// Catálogo de ejemplo para el MVP de SecureScan.
// Los precios son orientativos: sirve para demostrar el presupuesto automático.

export const CATALOG = {
  contact: {
    name: 'Contacto magnético',
    price: 25,
    color: '#22c55e',
    desc: 'Para puertas y ventanas. Detecta apertura.',
  },
  pir: {
    name: 'Detector PIR interior',
    price: 45,
    color: '#ffb81c',
    fov: 90,
    range: 9,
    desc: 'Volumétrico de movimiento, 90° y 9 m.',
  },
  cam_in: {
    name: 'Cámara interior',
    price: 89,
    color: '#38bdf8',
    fov: 100,
    range: 10,
    desc: 'Verificación visual en pasillos y accesos.',
  },
  cam_out: {
    name: 'Cámara exterior',
    price: 119,
    color: '#38bdf8',
    fov: 100,
    range: 12,
    desc: 'Perímetro sobre la puerta principal.',
  },
  siren: {
    name: 'Sirena interior',
    price: 59,
    color: '#ef4444',
    desc: 'Disuasión acústica en zona central.',
  },
  hub: {
    name: 'Centralita + app',
    price: 79,
    color: '#e2e8f0',
    desc: 'Cerebro del sistema y comunicación.',
  },
};

// Instalación por dispositivo (precio de ejemplo)
export const INSTALL_PRICE = 35;
export const VAT = 0.21;

export const ROOM_LABELS = {
  salon: 'Salón',
  cocina: 'Cocina',
  pasillo: 'Pasillo',
  dormitorio: 'Dormitorio',
  estudio: 'Estudio',
  bano: 'Baño',
  estancia: 'Estancia',
};
