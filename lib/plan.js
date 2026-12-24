// Modelo de plano y utilidades geométricas.
// Unidades en metros. Ejes: x derecha, z hacia abajo (vista superior).

let _id = 0;
export const nextId = (prefix) => `${prefix}_${(++_id).toString(36)}_${Date.now().toString(36)}`;

// ---- Plano de demostración: vivienda de ~72 m² construidos ----
export function demoPlan() {
  return {
    rooms: [
      { id: 'r_salon', name: 'Salón', kind: 'salon', x: 0, z: 0, w: 5, d: 4 },
      { id: 'r_cocina', name: 'Cocina', kind: 'cocina', x: 5, z: 0, w: 3, d: 3 },
      { id: 'r_pasillo', name: 'Pasillo', kind: 'pasillo', x: 0, z: 4, w: 5, d: 2.5 },
      { id: 'r_dorm', name: 'Dormitorio', kind: 'dormitorio', x: 0, z: 6.5, w: 3, d: 3.5 },
      { id: 'r_estudio', name: 'Estudio', kind: 'estudio', x: 3, z: 6.5, w: 2, d: 3.5 },
      { id: 'r_bano', name: 'Baño', kind: 'bano', x: 5, z: 3, w: 3, d: 3.5 },
    ],
    openings: [
      // Salón
      { id: 'o1', type: 'window', ax: 1.0, az: 0, bx: 2.4, bz: 0 },
      { id: 'o2', type: 'window', ax: 3.0, az: 0, bx: 4.4, bz: 0 },
      { id: 'o3', type: 'door', ax: 5, az: 1.5, bx: 5, bz: 2.4 }, // salón-cocina
      { id: 'o4', type: 'door', ax: 3.6, az: 4, bx: 4.5, bz: 4 }, // salón-pasillo
      // Cocina
      { id: 'o5', type: 'window', ax: 8, az: 0.8, bx: 8, bz: 2.2 },
      // Baño
      { id: 'o6', type: 'window', ax: 8, az: 4.0, bx: 8, bz: 5.0 },
      { id: 'o7', type: 'door', ax: 5, az: 4.6, bx: 5, bz: 5.5 }, // pasillo-baño
      // Acceso principal (muro oeste del pasillo, exterior)
      { id: 'o8', type: 'door', ax: 0, az: 4.8, bx: 0, bz: 5.8 },
      // Pasillo a dormitorio y estudio
      { id: 'o9', type: 'door', ax: 0.9, az: 6.5, bx: 1.8, bz: 6.5 },
      { id: 'o10', type: 'door', ax: 3.4, az: 6.5, bx: 4.3, bz: 6.5 },
      // Dormitorio
      { id: 'o11', type: 'window', ax: 0, az: 7.3, bx: 0, bz: 8.7 },
      { id: 'o12', type: 'window', ax: 0.8, az: 10, bx: 2.2, bz: 10 },
      // Estudio
      { id: 'o13', type: 'window', ax: 3.4, az: 10, bx: 4.6, bz: 10 },
      { id: 'o14', type: 'window', ax: 5, az: 7.3, bx: 5, bz: 8.5 },
    ],
    furniture: [
      { kind: 'sofa', x: 0.6, z: 2.2, w: 2.2, d: 0.9, h: 0.75 },
      { kind: 'table', x: 2.7, z: 1.3, w: 1.2, d: 0.7, h: 0.45 },
      { kind: 'counter', x: 5.2, z: 0.2, w: 2.6, d: 0.6, h: 0.9 },
      { kind: 'table', x: 6.0, z: 1.6, w: 1.2, d: 0.8, h: 0.75 },
      { kind: 'bed', x: 0.5, z: 7.0, w: 1.6, d: 2.0, h: 0.55 },
      { kind: 'wardrobe', x: 2.3, z: 8.4, w: 0.6, d: 1.4, h: 2.0 },
      { kind: 'desk', x: 3.2, z: 6.7, w: 1.5, d: 0.6, h: 0.75 },
      { kind: 'counter', x: 7.4, z: 3.4, w: 0.5, d: 1.2, h: 0.85 },
    ],
  };
}

// ---- Geometría de estancias ----
export function roomEdges(r) {
  return [
    { wall: 'N', ax: r.x, az: r.z, bx: r.x + r.w, bz: r.z },
    { wall: 'S', ax: r.x, az: r.z + r.d, bx: r.x + r.w, bz: r.z + r.d },
    { wall: 'W', ax: r.x, az: r.z, bx: r.x, bz: r.z + r.d },
    { wall: 'E', ax: r.x + r.w, az: r.z, bx: r.x + r.w, bz: r.z + r.d },
  ];
}

function normKey(ax, az, bx, bz) {
  let p = [
    [ax, az],
    [bx, bz],
  ];
  if (p[0][0] > p[1][0] || (p[0][0] === p[1][0] && p[0][1] > p[1][1])) p = [p[1], p[0]];
  return `${p[0][0].toFixed(2)},${p[0][1].toFixed(2)}->${p[1][0].toFixed(2)},${p[1][1].toFixed(2)}`;
}

// Aristas del edificio divididas en tramos: muro exterior (count=1) o interior compartido (count=2).
// Maneja muros compartidos parciales entre salas de distinto tamaño.
export function deriveEdges(plan) {
  const raw = [];
  for (const r of plan.rooms) {
    for (const e of roomEdges(r)) {
      raw.push({ ax: e.ax, az: e.az, bx: e.bx, bz: e.bz, roomId: r.id });
    }
  }
  const out = [];
  const seen = new Set();
  const pushSub = (ax, az, bx, bz, ext) => {
    const key = normKey(ax, az, bx, bz) + (ext ? '|E' : '|I');
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ key, ax, az, bx, bz, count: ext ? 1 : 2 });
  };

  for (const e of raw) {
    const dx = e.bx - e.ax;
    const dz = e.bz - e.az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const ux = dx / len;
    const uz = dz / len;

    // solapes colineales con aristas de OTRAS salas
    const cuts = [];
    for (const r2 of plan.rooms) {
      if (r2.id === e.roomId) continue;
      for (const e2 of roomEdges(r2)) {
        const d2x = e2.bx - e2.ax;
        const d2z = e2.bz - e2.az;
        const len2 = Math.hypot(d2x, d2z);
        if (len2 < 1e-6) continue;
        const u2x = d2x / len2;
        const u2z = d2z / len2;
        if (Math.abs(ux) > 0.5 && Math.abs(u2x) > 0.5) {
          if (Math.abs(e.az - e2.az) > 0.05) continue;
        } else if (Math.abs(uz) > 0.5 && Math.abs(u2z) > 0.5) {
          if (Math.abs(e.ax - e2.ax) > 0.05) continue;
        } else {
          continue;
        }
        const a = (e2.ax - e.ax) * ux + (e2.az - e.az) * uz;
        const b = (e2.bx - e.ax) * ux + (e2.bz - e.az) * uz;
        let s1 = Math.min(a, b);
        let s2 = Math.max(a, b);
        s1 = Math.max(0, s1);
        s2 = Math.min(len, s2);
        if (s2 - s1 > 0.05) cuts.push([s1, s2]);
      }
    }
    cuts.sort((p, q) => p[0] - q[0]);
    const merged = [];
    for (const c of cuts) {
      if (merged.length && c[0] <= merged[merged.length - 1][1] + 0.01) {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], c[1]);
      } else {
        merged.push([...c]);
      }
    }
    let t = 0;
    for (const [s1, s2] of merged) {
      if (s1 - t > 0.05) {
        pushSub(e.ax + ux * t, e.az + uz * t, e.ax + ux * s1, e.az + uz * s1, true);
      }
      pushSub(e.ax + ux * s1, e.az + uz * s1, e.ax + ux * s2, e.az + uz * s2, false);
      t = s2;
    }
    if (len - t > 0.05) {
      pushSub(e.ax + ux * t, e.az + uz * t, e.ax + ux * len, e.az + uz * len, true);
    }
  }
  return out;
}

// ¿El punto (segmento op) cae sobre la línea de la arista? Devuelve [t1,t2] en longitud de arista.
export function openingOnEdge(edge, op) {
  const dx = edge.bx - edge.ax;
  const dz = edge.bz - edge.az;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return null;
  const ux = dx / len;
  const uz = dz / len;
  const olen = Math.hypot(op.bx - op.ax, op.bz - op.az);
  const mx = (op.ax + op.bx) / 2;
  const mz = (op.az + op.bz) / 2;
  const t = (mx - edge.ax) * ux + (mz - edge.az) * uz;
  // distancia perpendicular del punto medio al segmento infinito de la arista
  const px = edge.ax + ux * t;
  const pz = edge.az + uz * t;
  const perp = Math.hypot(mx - px, mz - pz);
  if (perp > 0.05) return null;
  // la dirección del hueco debe ser paralela a la arista
  const oLenCheck = Math.abs((op.bx - op.ax) * ux + (op.bz - op.az) * uz) - olen;
  if (oLenCheck > 0.02) return null;
  const half = olen / 2;
  const t1 = t - half;
  const t2 = t + half;
  if (t2 < -0.05 || t1 > len + 0.05) return null;
  return [Math.max(0, t1), Math.min(len, t2), len];
}

export function findEdgeForOpening(edges, op) {
  for (const e of edges) {
    const r = openingOnEdge(e, op);
    if (r) return e;
  }
  return null;
}

export function roomAt(plan, x, z, pad = 0) {
  return plan.rooms.find(
    (r) => x >= r.x - pad && x <= r.x + r.w + pad && z >= r.z - pad && z <= r.z + r.d + pad
  );
}

export function bboxOf(plan) {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (const r of plan.rooms) {
    x0 = Math.min(x0, r.x);
    z0 = Math.min(z0, r.z);
    x1 = Math.max(x1, r.x + r.w);
    z1 = Math.max(z1, r.z + r.d);
  }
  if (!plan.rooms.length) return { x0: 0, z0: 0, x1: 10, z1: 8 };
  return { x0, z0, x1, z1 };
}

// Normal exterior de una arista exterior (count=1): apunta fuera del bbox de la vivienda
export function outwardNormal(edge, plan) {
  const dx = edge.bx - edge.ax;
  const dz = edge.bz - edge.az;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  let nx = -uz;
  let nz = ux;
  const mx = (edge.ax + edge.bx) / 2 + nx * 0.5;
  const mz = (edge.az + edge.bz) / 2 + nz * 0.5;
  const bb = bboxOf(plan);
  const cx = (bb.x0 + bb.x1) / 2;
  const cz = (bb.z0 + bb.z1) / 2;
  const inside =
    mx >= bb.x0 && mx <= bb.x1 && mz >= bb.z0 && mz <= bb.z1 &&
    roomAt(plan, mx, mz, 0.01);
  if (inside) {
    nx = -nx;
    nz = -nz;
  }
  return { nx, nz };
}
