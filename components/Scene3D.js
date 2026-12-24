'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATALOG } from '../lib/catalog';
import { deriveEdges, openingOnEdge, bboxOf } from '../lib/plan';

const WALL_H = 2.6;
const T_EXT = 0.2;
const T_INT = 0.14;

const FLOOR_COLORS = {
  salon: '#31435f',
  cocina: '#33465c',
  pasillo: '#2a3950',
  dormitorio: '#3a4a66',
  estudio: '#37485f',
  bano: '#2e3d55',
  estancia: '#31435f',
};

const FURNITURE_COLORS = {
  sofa: '#46586f',
  table: '#5d5142',
  counter: '#54636f',
  bed: '#4a5468',
  wardrobe: '#3f4a5c',
  desk: '#4a4438',
};

function sectorGeometry(dir, half, range) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const start = -dir - half;
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const th = start + (2 * half * i) / N;
    shape.lineTo(Math.cos(th) * range, Math.sin(th) * range);
  }
  shape.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  return g;
}

function buildHouseGroup(plan) {
  const group = new THREE.Group();
  const edges = deriveEdges(plan);

  // Suelos por estancia
  for (const r of plan.rooms) {
    const g = new THREE.PlaneGeometry(r.w, r.d);
    const m = new THREE.MeshStandardMaterial({ color: FLOOR_COLORS[r.kind] || FLOOR_COLORS.estancia, roughness: 0.95 });
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(r.x + r.w / 2, 0.02, r.z + r.d / 2);
    group.add(mesh);
  }

  // Muros con huecos
  const wallMatExt = new THREE.MeshStandardMaterial({ color: '#c7d3e4', roughness: 0.9 });
  const wallMatInt = new THREE.MeshStandardMaterial({ color: '#dde5ef', roughness: 0.95 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.22, roughness: 0.1 });

  for (const e of edges) {
    const dx = e.bx - e.ax;
    const dz = e.bz - e.az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const ux = dx / len;
    const uz = dz / len;
    const ext = e.count === 1;
    const T = ext ? T_EXT : T_INT;
    const mat = ext ? wallMatExt : wallMatInt;

    const gaps = [];
    for (const op of plan.openings) {
      const r = openingOnEdge(e, op);
      if (r) gaps.push({ t1: r[0], t2: r[1], type: op.type });
    }
    gaps.sort((a, b) => a.t1 - b.t1);

    const addBox = (t1, t2, y0, y1, material, thick = T) => {
      const l = Math.max(t2 - t1, 0.01);
      const g = new THREE.BoxGeometry(l, y1 - y0, thick);
      const mesh = new THREE.Mesh(g, material);
      const cx = e.ax + ux * ((t1 + t2) / 2);
      const cz = e.az + uz * ((t1 + t2) / 2);
      mesh.position.set(cx, (y0 + y1) / 2, cz);
      mesh.rotation.y = Math.atan2(-uz, ux);
      group.add(mesh);
    };

    let t0 = 0;
    for (const gp of gaps) {
      if (gp.t1 - t0 > 0.05) addBox(t0, gp.t1, 0, WALL_H, mat);
      if (gp.type === 'door') {
        addBox(gp.t1, gp.t2, 2.05, WALL_H, mat);
      } else {
        addBox(gp.t1, gp.t2, 0, 0.95, mat);
        addBox(gp.t1, gp.t2, 2.15, WALL_H, mat);
        addBox(gp.t1, gp.t2, 0.95, 2.15, glassMat, 0.04);
      }
      t0 = gp.t2;
    }
    if (len - t0 > 0.05) addBox(t0, len, 0, WALL_H, mat);
  }

  // Mobiliario sencillo
  const furnMatCache = {};
  for (const f of plan.furniture || []) {
    const color = FURNITURE_COLORS[f.kind] || '#58657d';
    if (!furnMatCache[color]) furnMatCache[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
    const g = new THREE.BoxGeometry(f.w, f.h, f.d);
    const mesh = new THREE.Mesh(g, furnMatCache[color]);
    mesh.position.set(f.x + f.w / 2, f.h / 2, f.z + f.d / 2);
    group.add(mesh);
  }

  return group;
}

function buildDevicesGroup(analysis, showZones, selectedId) {
  const group = new THREE.Group();
  const hitMeshes = [];
  if (!analysis) return { group, hitMeshes };

  for (const d of analysis.devices) {
    const meta = CATALOG[d.type];
    const selected = d.id === selectedId;
    let body = null;

    if (d.type === 'pir') {
      body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: meta.color, emissive: selected ? '#ffb81c' : '#000000', emissiveIntensity: selected ? 0.7 : 0, roughness: 0.5 })
      );
      body.position.set(d.x, d.y, d.z);
    } else if (d.type === 'cam_in' || d.type === 'cam_out') {
      body = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.12, 0.16),
        new THREE.MeshStandardMaterial({ color: meta.color, emissive: selected ? '#38bdf8' : '#000000', emissiveIntensity: selected ? 0.7 : 0, roughness: 0.5 })
      );
      body.position.set(d.x, d.y, d.z);
    } else if (d.type === 'contact') {
      body = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 12),
        new THREE.MeshStandardMaterial({ color: meta.color, emissive: selected ? '#22c55e' : '#000000', emissiveIntensity: selected ? 0.7 : 0, roughness: 0.5 })
      );
      body.position.set(d.x, d.y, d.z);
    } else if (d.type === 'siren') {
      body = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.1, 0.16),
        new THREE.MeshStandardMaterial({ color: meta.color, emissive: selected ? '#ef4444' : '#000000', emissiveIntensity: selected ? 0.6 : 0, roughness: 0.5 })
      );
      body.position.set(d.x, d.y, d.z);
    } else if (d.type === 'hub') {
      body = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.07),
        new THREE.MeshStandardMaterial({ color: meta.color, roughness: 0.6, emissive: selected ? '#ffffff' : '#000000', emissiveIntensity: selected ? 0.4 : 0 })
      );
      body.position.set(d.x, d.y, d.z);
    }

    if (body) {
      body.userData.deviceId = d.id;
      group.add(body);
      hitMeshes.push(body);
    }

    // Zonas de detección (conos/sectores)
    if (showZones && (d.type === 'pir' || d.type === 'cam_in' || d.type === 'cam_out')) {
      const range = CATALOG[d.type].range;
      const half = ((CATALOG[d.type].fov / 2) * Math.PI) / 180;
      const g = sectorGeometry(d.dir, half, range);
      const color = d.type === 'pir' ? '#ffb81c' : '#38bdf8';
      const m = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: selected ? 0.3 : 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const sec = new THREE.Mesh(g, m);
      sec.position.set(d.x, d.y - (d.type === 'pir' ? 0.18 : 0.12), d.z);
      group.add(sec);
      const edge = new THREE.LineLoop(
        new THREE.EdgesGeometry(g),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: selected ? 0.9 : 0.45 })
      );
      edge.position.copy(sec.position);
      group.add(edge);
    }
  }
  return { group, hitMeshes };
}

export default function Scene3D({ plan, analysis, showZones, selectedId, onSelect }) {
  const mountRef = useRef(null);
  const stateRef = useRef(null);
  const propsRef = useRef({ plan, analysis, showZones, selectedId, onSelect });
  propsRef.current = { plan, analysis, showZones, selectedId, onSelect };

  useEffect(() => {
    const mount = mountRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a1428');
    scene.fog = new THREE.Fog('#0a1428', 30, 70);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 3;
    controls.maxDistance = 45;

    scene.add(new THREE.HemisphereLight('#dfe9ff', '#22314d', 1.0));
    const dir = new THREE.DirectionalLight('#fff4d6', 1.3);
    dir.position.set(14, 20, 10);
    scene.add(dir);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: '#0c1930', roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);
    const grid = new THREE.GridHelper(80, 80, '#1c2c4a', '#13213a');
    grid.position.y = 0;
    scene.add(grid);

    const st = { scene, camera, renderer, controls, houseGroup: null, devicesGroup: null, hitMeshes: [], raycaster: new THREE.Raycaster(), ro: null, raf: 0 };
    stateRef.current = st;

    // ---- Cámara inicial centrada en la vivienda ----
    const bb = bboxOf(plan);
    const cx = (bb.x0 + bb.x1) / 2;
    const cz = (bb.z0 + bb.z1) / 2;
    const span = Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0);
    camera.position.set(cx + span * 1.15, span * 1.05 + 4, cz + span * 1.2);
    controls.target.set(cx, 0.6, cz);
    controls.update();

    // ---- Resize ----
    const resize = () => {
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 500;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    st.ro = new ResizeObserver(resize);
    st.ro.observe(mount);
    resize();

    // ---- Click en dispositivos ----
    const onClick = (ev) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
      st.raycaster.setFromCamera(ndc, camera);
      const hits = st.raycaster.intersectObjects(st.hitMeshes, false);
      if (hits.length && propsRef.current.onSelect) propsRef.current.onSelect(hits[0].object.userData.deviceId);
    };
    renderer.domElement.addEventListener('click', onClick);

    // ---- Bucle ----
    const animate = () => {
      st.raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(st.raf);
      st.ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconstruir casa cuando cambia el plano
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    if (st.houseGroup) {
      st.scene.remove(st.houseGroup);
      st.houseGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    st.houseGroup = buildHouseGroup(plan);
    st.scene.add(st.houseGroup);
  }, [plan]);

  // Reconstruir dispositivos cuando cambian
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    if (st.devicesGroup) {
      st.scene.remove(st.devicesGroup);
      st.devicesGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    const { group, hitMeshes } = buildDevicesGroup(analysis, showZones, selectedId);
    st.devicesGroup = group;
    st.hitMeshes = hitMeshes;
    st.scene.add(group);
  }, [analysis, showZones, selectedId]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />;
}
