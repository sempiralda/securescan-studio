'use client';

import { useEffect, useRef } from 'react';
import { deriveEdges, openingOnEdge, roomEdges, bboxOf, roomAt, nextId } from '../lib/plan';

const TOOL_COLORS = {
  view: '#8fa3c0',
  room: '#ffb81c',
  door: '#ffb81c',
  window: '#38bdf8',
  erase: '#ef4444',
};

const snap = (v) => Math.round(v / 0.25) * 0.25;

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 1e-9) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (len * len)));
  const cx = ax + (dx * t);
  const cz = az + (dz * t);
  return { d: Math.hypot(px - cx, pz - cz), t, cx, cz, len };
}

export default function PlanEditor({ plan, analysis, tool, onPlanChange, onToast, selectedId }) {
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { plan, analysis, tool, onPlanChange, onToast, selectedId };

  // ---- Transformación mundo <-> pantalla ----
  const getTransform = (canvas, bb) => {
    const pad = 34;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const bw = Math.max(bb.x1 - bb.x0, 4);
    const bh = Math.max(bb.z1 - bb.z0, 4);
    const s = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
    const ox = (w - bw * s) / 2 - bb.x0 * s;
    const oy = (h - bh * s) / 2 - bb.z0 * s;
    return { s, ox, oy, w, h };
  };

  const toWorld = (ev) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const { plan } = propsRef.current;
    const { s, ox, oy } = getTransform(canvas, bboxOf(plan));
    return {
      x: (ev.clientX - rect.left - ox) / s,
      z: (ev.clientY - rect.top - oy) / s,
    };
  };

  // ---- Dibujo ----
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { plan, analysis, tool, selectedId } = propsRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const bb = bboxOf(plan);
    const { s, ox, oy } = getTransform(canvas, bb);
    const X = (x) => x * s + ox;
    const Y = (z) => z * s + oy;

    // Rejilla
    ctx.strokeStyle = 'rgba(244,247,251,0.05)';
    ctx.lineWidth = 1;
    for (let gx = Math.floor(bb.x0); gx <= Math.ceil(bb.x1); gx++) {
      ctx.beginPath();
      ctx.moveTo(X(gx), Y(bb.z0 - 1));
      ctx.lineTo(X(gx), Y(bb.z1 + 1));
      ctx.stroke();
    }
    for (let gz = Math.floor(bb.z0); gz <= Math.ceil(bb.z1); gz++) {
      ctx.beginPath();
      ctx.moveTo(X(bb.x0 - 1), Y(gz));
      ctx.lineTo(X(bb.x1 + 1), Y(gz));
      ctx.stroke();
    }

    // Estancias
    for (const r of plan.rooms) {
      ctx.fillStyle = 'rgba(56,84,131,0.28)';
      ctx.strokeStyle = '#4a6390';
      ctx.lineWidth = 1.5;
      ctx.fillRect(X(r.x), Y(r.z), r.w * s, r.d * s);
      ctx.strokeRect(X(r.x), Y(r.z), r.w * s, r.d * s);
      ctx.fillStyle = '#9fb0c8';
      ctx.font = `${Math.max(11, Math.min(14, s * 0.55))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(r.name, X(r.x + r.w / 2), Y(r.z + r.d / 2));
    }

    // Mobiliario (trazo discontinuo)
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(159,176,200,0.4)';
    for (const f of plan.furniture || []) {
      ctx.strokeRect(X(f.x), Y(f.z), f.w * s, f.d * s);
    }
    ctx.setLineDash([]);

    // Aperturas
    for (const op of plan.openings) {
      const isDoor = op.type === 'door';
      ctx.strokeStyle = isDoor ? '#ffb81c' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(op.ax), Y(op.az));
      ctx.lineTo(X(op.bx), Y(op.bz));
      ctx.stroke();
      // hoja de puerta (línea perpendicular al hueco)
      if (isDoor) {
        const len = Math.hypot(op.bx - op.ax, op.bz - op.az);
        const ux = (op.bx - op.ax) / len;
        const uz = (op.bz - op.az) / len;
        const room = roomAt(plan, op.ax + ux * len / 2 + uz * 0.5, op.az + uz * len / 2 - ux * 0.5, 0.05)
          || roomAt(plan, op.ax + ux * len / 2 - uz * 0.5, op.az + uz * len / 2 + ux * 0.5, 0.05);
        const sign = room ? 1 : -1;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(X(op.ax), Y(op.az));
        ctx.lineTo(X(op.ax - uz * len * sign), Y(op.az + ux * len * sign));
        ctx.stroke();
      }
    }

    // Zonas de detección (vista superior)
    if (analysis) {
      for (const d of analysis.devices) {
        if (d.type === 'pir' || d.type === 'cam_in' || d.type === 'cam_out') {
          const meta = d.type === 'pir' ? { fov: 90, range: 9 } : { fov: 100, range: d.type === 'cam_out' ? 12 : 10 };
          const half = ((meta.fov / 2) * Math.PI) / 180;
          const r = Math.min(meta.range * s, 400);
          ctx.fillStyle = d.type === 'pir' ? 'rgba(255,184,28,0.10)' : 'rgba(56,189,248,0.10)';
          ctx.beginPath();
          ctx.moveTo(X(d.x), Y(d.z));
          ctx.arc(X(d.x), Y(d.z), r, d.dir - half, d.dir + half);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = d.type === 'contact' ? '#22c55e' : d.type === 'siren' ? '#ef4444' : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(X(d.x), Y(d.z), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Dispositivo seleccionado
    if (selectedId && analysis) {
      const d = analysis.devices.find((x) => x.id === selectedId);
      if (d) {
        ctx.strokeStyle = '#ffb81c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(d.x), Y(d.z), 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Vista previa de nueva sala
    if (dragRef.current && dragRef.current.preview) {
      const { x1, z1, x2, z2 } = dragRef.current.preview;
      ctx.fillStyle = 'rgba(255,184,28,0.18)';
      ctx.strokeStyle = '#ffb81c';
      ctx.setLineDash([5, 4]);
      ctx.fillRect(X(Math.min(x1, x2)), Y(Math.min(z1, z2)), Math.abs(x2 - x1) * s, Math.abs(z2 - z1) * s);
      ctx.strokeRect(X(Math.min(x1, x2)), Y(Math.min(z1, z2)), Math.abs(x2 - x1) * s, Math.abs(z2 - z1) * s);
      ctx.setLineDash([]);
    }

    // Cursor según herramienta
    canvas.style.cursor = tool === 'view' ? 'grab' : tool === 'erase' ? 'not-allowed' : 'crosshair';
  };

  useEffect(() => {
    draw();
    const canvas = canvasRef.current;
    const ro = new ResizeObserver(() => draw());
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, analysis, tool, selectedId]);

  // ---- Interacción ----
  const onPointerDown = (ev) => {
    const { plan, tool } = propsRef.current;
    const p = toWorld(ev);
    if (tool === 'room') {
      dragRef.current = { x1: snap(p.x), z1: snap(p.z), x2: snap(p.x), z2: snap(p.z), preview: { x1: snap(p.x), z1: snap(p.z), x2: snap(p.x), z2: snap(p.z) } };
      canvasRef.current.setPointerCapture(ev.pointerId);
    }
    void plan;
  };

  const onPointerMove = (ev) => {
    const drag = dragRef.current;
    if (!drag) return;
    const p = toWorld(ev);
    drag.x2 = snap(p.x);
    drag.z2 = snap(p.z);
    drag.preview = { x1: drag.x1, z1: drag.z1, x2: drag.x2, z2: drag.z2 };
    draw();
  };

  const onPointerUp = (ev) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    const { plan, onPlanChange, onToast } = propsRef.current;
    const x1 = Math.min(drag.x1, drag.x2);
    const x2 = Math.max(drag.x1, drag.x2);
    const z1 = Math.min(drag.z1, drag.z2);
    const z2 = Math.max(drag.z1, drag.z2);
    const w = x2 - x1;
    const d = z2 - z1;
    if (w < 1.5 || d < 1.5) {
      onToast('La sala debe medir al menos 1,5 × 1,5 m.');
      draw();
      return;
    }
    const overlap = plan.rooms.some(
      (r) => x1 < r.x + r.w - 0.01 && x2 > r.x + 0.01 && z1 < r.z + r.d - 0.01 && z2 > r.z + 0.01
    );
    if (overlap) {
      onToast('Las salas no pueden solaparse. Deben quedar pegadas o separadas.');
      draw();
      return;
    }
    const n = plan.rooms.length + 1;
    const room = { id: nextId('rm'), name: `Estancia ${n}`, kind: 'estancia', x: x1, z: z1, w, d };
    onPlanChange({ ...plan, rooms: [...plan.rooms, room] });
  };

  const onClickTool = (ev) => {
    const { plan, tool, onPlanChange, onToast } = propsRef.current;
    if (tool === 'view') return;
    const p = toWorld(ev);
    const edges = deriveEdges(plan);

    if (tool === 'door' || tool === 'window') {
      let best = null;
      for (const e of edges) {
        const r = distToSegment(p.x, p.z, e.ax, e.az, e.bx, e.bz);
        if (r.d < 0.45 && (!best || r.d < best.r.d)) best = { e, r };
      }
      if (!best) {
        onToast('Haz clic sobre un muro (cerca de una línea de muro).');
        return;
      }
      const { e, r } = best;
      const width = tool === 'door' ? 0.9 : 1.2;
      const isExt = e.count === 1;
      if (tool === 'window' && !isExt) {
        onToast('Las ventanas solo pueden irse en muros exteriores.');
        return;
      }
      const len = r.len;
      let t = Math.max(width / 2 + 0.1, Math.min(len - width / 2 - 0.1, r.t));
      const dx = (e.bx - e.ax) / len;
      const dz = (e.bz - e.az) / len;
      const t1 = t - width / 2;
      const t2 = t + width / 2;
      const op = {
        id: nextId('op'),
        type: tool === 'door' ? 'door' : 'window',
        ax: e.ax + dx * t1,
        az: e.az + dz * t1,
        bx: e.ax + dx * t2,
        bz: e.az + dz * t2,
      };
      onPlanChange({ ...plan, openings: [...plan.openings, op] });
      return;
    }

    if (tool === 'erase') {
      // primero aperturas
      for (const op of plan.openings) {
        const r = distToSegment(p.x, p.z, op.ax, op.az, op.bx, op.bz);
        if (r.d < 0.3) {
          onPlanChange({ ...plan, openings: plan.openings.filter((o) => o.id !== op.id) });
          return;
        }
      }
      // luego estancias
      const room = roomAt(plan, p.x, p.z, 0.02);
      if (room) {
        const itsEdges = roomEdges(room).map((re) => ({ re, key: [re.ax, re.az, re.bx, re.bz] }));
        const openings = plan.openings.filter((op) => {
          return !itsEdges.some(({ re }) => openingOnEdge(re, op));
        });
        // las aperturas compartidas con otras salas (muro interior) se conservan solo si otra sala sigue existiendo:
        const others = plan.rooms.filter((r2) => r2.id !== room.id);
        const keep = openings.concat(
          plan.openings.filter((op) => {
            const onRoom = itsEdges.some(({ re }) => openingOnEdge(re, op));
            if (!onRoom) return true;
            return others.some((r2) => roomEdges(r2).some((re2) => openingOnEdge(re2, op)));
          })
        );
        onPlanChange({
          ...plan,
          rooms: plan.rooms.filter((r) => r.id !== room.id),
          openings: keep,
        });
        onToast(`"${room.name}" eliminada junto con sus huecos.`);
        return;
      }
      onToast('Nada que borrar aquí.');
    }
  };

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onClick={onClickTool}
    />
  );
}
