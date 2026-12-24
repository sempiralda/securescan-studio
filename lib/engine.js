// Motor de recomendación (reglas deterministas) + cobertura + presupuesto.
// Es el corazón del MVP: cada decisión es explicable (por qué aquí y por qué este dispositivo).

import { CATALOG, INSTALL_PRICE, VAT } from './catalog';
import { deriveEdges, findEdgeForOpening, roomAt, roomEdges, bboxOf, outwardNormal, nextId } from './plan';

const PIR_RANGE = CATALOG.pir.range;
const PIR_HALF = ((CATALOG.pir.fov / 2) * Math.PI) / 180;
const CAM_IN_RANGE = CATALOG.cam_in.range;
const CAM_IN_HALF = ((CATALOG.cam_in.fov / 2) * Math.PI) / 180;

function angleDiff(a, b) {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

// Muestrea puntos dentro de la estancia (rejilla 0.5 m con margen)
function sampleRoom(r, step = 0.5, inset = 0.3) {
  const pts = [];
  for (let x = r.x + inset; x <= r.x + r.w - inset + 1e-9; x += step) {
    for (let z = r.z + inset; z <= r.z + r.d - inset + 1e-9; z += step) {
      pts.push([Math.min(x, r.x + r.w - inset), Math.min(z, r.z + r.d - inset)]);
    }
  }
  return pts;
}

function sectorCovers(pt, dev, range, half) {
  const dx = pt[0] - dev.x;
  const dz = pt[1] - dev.z;
  const dist = Math.hypot(dx, dz);
  if (dist > range) return false;
  const ang = Math.atan2(dz, dx);
  return angleDiff(ang, dev.dir) <= half;
}

function bestCornerFor(r, existing = []) {
  const pts = sampleRoom(r, 0.4, 0.15);
  const cx = r.x + r.w / 2;
  const cz = r.z + r.d / 2;
  const corners = [
    [r.x + 0.22, r.z + 0.22],
    [r.x + r.w - 0.22, r.z + 0.22],
    [r.x + 0.22, r.z + r.d - 0.22],
    [r.x + r.w - 0.22, r.z + r.d - 0.22],
  ];
  let best = null;
  for (const [px, pz] of corners) {
    const dev = { x: px, z: pz, dir: Math.atan2(cz - pz, cx - px) };
    if (existing.some((d) => Math.hypot(d.x - px, d.z - pz) < 1.2)) continue;
    const cov = pts.filter((p) => sectorCovers(p, dev, PIR_RANGE, PIR_HALF)).length / pts.length;
    if (!best || cov > best.cov) best = { x: px, z: pz, dir: dev.dir, cov };
  }
  return { best, pts };
}

export function analyze(plan) {
  const edges = deriveEdges(plan);
  const isExtEdge = (e) => e.count === 1;
  const devices = [];
  const notes = [];

  const classifyOpenings = plan.openings.map((op) => {
    const edge = findEdgeForOpening(edges, op);
    return { op, edge, ext: edge ? isExtEdge(edge) : false };
  });

  // 1) Contactos en cada apertura (puertas y ventanas)
  const accessPoints = classifyOpenings.filter((c) => c.ext).length;
  for (const { op, edge, ext } of classifyOpenings) {
    const mid = { x: (op.ax + op.bx) / 2, z: (op.az + op.bz) / 2 };
    const room = roomAt(plan, mid.x + (edge && (edge.ax === edge.bx) ? (mid.x >= (edge.ax + edge.bx) / 2 ? -0.2 : 0.2) : 0), mid.z + (edge && (edge.az === edge.bz) ? (mid.z >= (edge.az + edge.bz) / 2 ? -0.2 : 0.2) : 0)) || roomAt(plan, mid.x, mid.z, 0.4);
    devices.push({
      id: nextId('ct'),
      type: 'contact',
      x: mid.x,
      z: mid.z,
      y: op.type === 'window' ? 1.5 : 1.0,
      onOpening: op.id,
      ext,
      roomId: room ? room.id : null,
      why: ext ? 'Punto de acceso exterior: apertura no supervisada sin él.' : 'Puerta interior: control de tránsito y zona segura.',
    });
  }

  // 2) PIR por estancia (excepto baño): esquina que maximiza cobertura
  const roomsPir = {};
  for (const r of plan.rooms) {
    if (r.kind === 'bano') continue;
    if (r.w * r.d < 3.5) continue;
    const placed = [];
    const { best, pts } = bestCornerFor(r, placed);
    if (!best) continue;
    placed.push(best);
    devices.push({
      id: nextId('pir'),
      type: 'pir',
      x: best.x,
      z: best.z,
      y: 2.1,
      dir: best.dir,
      roomId: r.id,
      why: `Esquina con mayor cobertura de la estancia (${Math.round(best.cov * 100)} % muestreada).`,
    });
    roomsPir[r.id] = [best];
    // Estancias grandes: segundo PIR si la cobertura cae por debajo del 85 %
    if (r.w * r.d > 16) {
      const cov1 = pts.filter((p) => placed.some((d) => sectorCovers(p, d, PIR_RANGE, PIR_HALF))).length / pts.length;
      if (cov1 < 0.85) {
        const uncovered = pts.filter((p) => !placed.some((d) => sectorCovers(p, d, PIR_RANGE, PIR_HALF)));
        const ux = uncovered.reduce((s, p) => s + p[0], 0) / uncovered.length;
        const uz = uncovered.reduce((s, p) => s + p[1], 0) / uncovered.length;
        const corners = [
          [r.x + 0.22, r.z + 0.22],
          [r.x + r.w - 0.22, r.z + 0.22],
          [r.x + 0.22, r.z + r.d - 0.22],
          [r.x + r.w - 0.22, r.z + r.d - 0.22],
        ];
        let best2 = null;
        for (const [px, pz] of corners) {
          const dev = { x: px, z: pz, dir: Math.atan2(uz - pz, ux - px) };
          const total = pts.filter(
            (p) => placed.some((d) => sectorCovers(p, d, PIR_RANGE, PIR_HALF)) || sectorCovers(p, dev, PIR_RANGE, PIR_HALF)
          ).length / pts.length;
          if (!best2 || total > best2.total) best2 = { x: px, z: pz, dir: dev.dir, total };
        }
        if (best2 && best2.total > cov1 + 0.02) {
          placed.push(best2);
          devices.push({
            id: nextId('pir'),
            type: 'pir',
            x: best2.x,
            z: best2.z,
            y: 2.1,
            dir: best2.dir,
            roomId: r.id,
            why: `Refuerzo para eliminar puntos ciegos (cobertura combinada ${Math.round(best2.total * 100)} %).`,
          });
        }
      }
    }
  }

  // 3) Puerta principal: cámara exterior + cámara interior + centralita
  const mainDoor = classifyOpenings.find(({ op, ext }) => ext && op.type === 'door');
  if (mainDoor) {
    const { op, edge } = mainDoor;
    const { nx, nz } = outwardNormal(edge, plan);
    const mid = { x: (op.ax + op.bx) / 2, z: (op.az + op.bz) / 2 };
    devices.push({
      id: nextId('co'),
      type: 'cam_out',
      x: mid.x + nx * 0.35,
      z: mid.z + nz * 0.35,
      y: 2.5,
      dir: Math.atan2(nz, nx),
      roomId: null,
      why: 'Cubre el acceso principal desde el exterior: identificación antes de que entren.',
    });
    const inRoom = roomAt(plan, mid.x - nx * 0.5, mid.z - nz * 0.5, 0.1) || roomAt(plan, mid.x, mid.z, 0.4);
    if (inRoom) {
      devices.push({
        id: nextId('ci'),
        type: 'cam_in',
        x: mid.x - nx * 0.5,
        z: mid.z - nz * 0.5,
        y: 2.4,
        dir: Math.atan2(nz, nx) + Math.PI, // apunta hacia dentro
        roomId: inRoom.id,
        why: 'Verificación visual del acceso desde dentro.',
      });
    }
    devices.push({
      id: nextId('hb'),
      type: 'hub',
      x: mid.x - nx * 0.7,
      z: mid.z - nz * 0.7,
      y: 1.3,
      roomId: inRoom ? inRoom.id : null,
      why: 'Junto al acceso principal: cableado corto y ubicación estándar.',
    });
  } else {
    notes.push('Sin puerta exterior en el plano: no se han generado cámaras ni centralita. Añade una puerta en un muro exterior.');
  }

  // 4) Sirena en el centro de la mayor estancia
  const biggest = [...plan.rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0];
  if (biggest) {
    devices.push({
      id: nextId('si'),
      type: 'siren',
      x: biggest.x + biggest.w / 2,
      z: biggest.z + biggest.d / 2,
      y: 2.2,
      roomId: biggest.id,
      why: `Zona central de la vivienda (${biggest.name}): máxima audibilidad.`,
    });
  }

  // ---- Cobertura interior por estancia (el baño se protege por contactos, sin volumétrico) ----
  const byRoom = {};
  let covPts = 0;
  let allPts = 0;
  for (const r of plan.rooms) {
    const sensors = devices.filter(
      (d) => d.roomId === r.id && (d.type === 'pir' || d.type === 'cam_in')
    );
    const pts = sampleRoom(r, 0.4, 0.15);
    const covered = pts.filter((p) =>
      sensors.some((d) => sectorCovers(p, d, d.type === 'pir' ? PIR_RANGE : CAM_IN_RANGE, d.type === 'pir' ? PIR_HALF : CAM_IN_HALF))
    ).length;
    byRoom[r.id] = { pct: pts.length ? covered / pts.length : 1, pir: sensors.filter((d) => d.type === 'pir').length, cam: sensors.filter((d) => d.type === 'cam_in').length, volumetric: r.kind !== 'bano' };
    if (r.kind !== 'bano') {
      covPts += covered;
      allPts += pts.length;
    }
  }

  // ---- Vulnerabilidades atendidas / notas ----
  const weakRooms = plan.rooms.filter((r) => byRoom[r.id] && byRoom[r.id].volumetric && byRoom[r.id].pct < 0.75).map((r) => r.name);
  if (weakRooms.length) notes.push(`Cobertura mejorable (<75 %) en: ${weakRooms.join(', ')}. Considera refuerzos o revisar el plano.`);
  const noPir = plan.rooms.filter((r) => r.kind !== 'bano' && r.w * r.d >= 3.5 && !devices.some((d) => d.type === 'pir' && d.roomId === r.id)).map((r) => r.name);
  if (noPir.length) notes.push(`Sin detector de movimiento en: ${noPir.join(', ')}.`);

  return {
    devices,
    coverage: {
      total: allPts ? covPts / allPts : 0,
      byRoom,
    },
    stats: {
      area: plan.rooms.reduce((s, r) => s + r.w * r.d, 0),
      rooms: plan.rooms.length,
      extDoors: classifyOpenings.filter(({ op, ext }) => ext && op.type === 'door').length,
      windows: classifyOpenings.filter(({ op, ext }) => ext && op.type === 'window').length,
      intDoors: classifyOpenings.filter(({ op, ext }) => !ext && op.type === 'door').length,
      accessPoints,
    },
    notes,
  };
}

export function quote(devices) {
  const counts = {};
  for (const d of devices) counts[d.type] = (counts[d.type] || 0) + 1;
  const lines = Object.entries(counts).map(([type, n]) => ({
    type,
    name: CATALOG[type].name,
    n,
    unit: CATALOG[type].price,
    subtotal: n * CATALOG[type].price,
  }));
  const installN = devices.length;
  const installSubtotal = installN * INSTALL_PRICE;
  const net = lines.reduce((s, l) => s + l.subtotal, 0) + installSubtotal;
  const vat = net * VAT;
  return {
    lines,
    installN,
    installPrice: INSTALL_PRICE,
    installSubtotal,
    net,
    vat,
    total: net + vat,
  };
}
