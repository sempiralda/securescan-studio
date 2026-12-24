'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import PlanEditor from '../components/PlanEditor';
import ReportModal from '../components/ReportModal';
import { demoPlan } from '../lib/plan';
import { analyze, quote as computeQuote } from '../lib/engine';
import { CATALOG, ROOM_LABELS } from '../lib/catalog';

const Scene3DClient = dynamic(() => import('../components/Scene3D'), {
  ssr: false,
  loading: () => <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9fb0c8' }}>Cargando gemelo 3D…</div>,
});

const TOOLS = [
  { id: 'view', label: 'Ver' },
  { id: 'room', label: 'Sala' },
  { id: 'door', label: 'Puerta' },
  { id: 'window', label: 'Ventana' },
  { id: 'erase', label: 'Borrar' },
];

export default function Page() {
  const [plan, setPlan] = useState(demoPlan);
  const [analysis, setAnalysis] = useState(null);
  const [quote, setQuote] = useState(null);
  const [tool, setTool] = useState('view');
  const [showZones, setShowZones] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewTab, setViewTab] = useState('3d');
  const [roomKinds, setRoomKinds] = useState({});

  const runAnalysis = (p) => {
    const a = analyze(p);
    setAnalysis(a);
    setQuote(computeQuote(a.devices));
    return a;
  };

  // Análisis inicial + reanálisis al cambiar el plano
  useEffect(() => {
    runAnalysis(plan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 3200);
  };

  const onPlanChange = (np) => {
    setPlan(np);
    setSelectedId(null);
  };

  const resetDemo = () => {
    setPlan(demoPlan());
    setSelectedId(null);
    setTool('view');
    showToast('Plano de demostración restaurado.');
  };

  const roomById = useMemo(() => {
    const m = {};
    for (const r of plan.rooms) m[r.id] = r;
    return m;
  }, [plan]);

  const devicesGrouped = useMemo(() => {
    if (!analysis) return [];
    const order = ['cam_out', 'cam_in', 'pir', 'contact', 'siren', 'hub'];
    return [...analysis.devices].sort(
      (a, b) => order.indexOf(a.type) - order.indexOf(b.type)
    );
  }, [analysis]);

  const covTotal = analysis ? Math.round(analysis.coverage.total * 100) : 0;
  const devCount = analysis ? analysis.devices.length : 0;
  const quoteTotal = quote ? quote.total : 0;

  const changeRoomKind = (roomId, kind) => {
    setPlan({
      ...plan,
      rooms: plan.rooms.map((r) => (r.id === roomId ? { ...r, kind } : r)),
    });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo">SecureScan<span className="dot">.</span></span>
          <span className="tag">MVP · Gemelo digital de seguridad</span>
        </div>
        <div className="spacer" />
        <div className="tool-group">
          <span className="tool-label">Editor</span>
          {TOOLS.map((t) => (
            <button
              key={t.id}
              className={`btn ${tool === t.id ? 'on' : ''}`}
              onClick={() => setTool(t.id)}
              title={
                {
                  view: 'Orbitar el plano sin editar',
                  room: 'Arrastra para dibujar una sala rectangular',
                  door: 'Clic sobre un muro para colocar una puerta',
                  window: 'Clic sobre un muro exterior para colocar una ventana',
                  erase: 'Clic para borrar aperturas o salas',
                }[t.id]
              }
            >
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn" onClick={resetDemo}>Restablecer demo</button>
        <button className={`btn ${showZones ? 'on' : ''}`} onClick={() => setShowZones((v) => !v)}>
          Zonas de detección
        </button>
        <button className="btn" onClick={() => setReportOpen(true)}>Informe</button>
        <button className="btn btn-primary" onClick={() => runAnalysis(plan)}>Analizar y proteger</button>
      </header>

      <div className="main">
        <aside className="panel">
          <div>
            <div className="section-title">Vivienda</div>
            <div className="metric-row">
              <div className="metric">
                <div className="num">{plan.rooms.reduce((s, r) => s + r.w * r.d, 0).toFixed(1)}</div>
                <div className="lbl">m² construidos</div>
              </div>
              <div className="metric">
                <div className="num">{plan.rooms.length}</div>
                <div className="lbl">estancias</div>
              </div>
            </div>
          </div>

          <div>
            <div className="section-title">Estancias</div>
            <div className="card">
              {plan.rooms.map((r) => (
                <div key={r.id} className="room-row">
                  <select value={r.kind} onChange={(e) => changeRoomKind(r.id, e.target.value)}>
                    {Object.entries(ROOM_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>{lbl}</option>
                    ))}
                  </select>
                  <span className="area">{(r.w * r.d).toFixed(1)} m²</span>
                </div>
              ))}
              <p className="muted small" style={{ margin: '8px 2px 0' }}>
                Herramienta <b>Sala</b>: arrastra para dibujar. <b>Puerta/Ventana</b>: clic sobre un muro. <b>Borrar</b>: clic sobre el elemento.
              </p>
            </div>
          </div>

          {analysis && (
            <div>
              <div className="section-title">Diagnóstico</div>
              <div className="card">
                <div className="quote-line">
                  <span className="muted">Puntos de acceso exteriores</span>
                  <span className="num">{analysis.stats.accessPoints}</span>
                </div>
                <div className="quote-line">
                  <span className="muted">Ventanas</span>
                  <span className="num">{analysis.stats.windows}</span>
                </div>
                <div className="quote-line" style={{ borderBottom: 'none' }}>
                  <span className="muted">Cobertura interior</span>
                  <span className="num" style={{ color: covTotal >= 85 ? '#22c55e' : covTotal >= 70 ? '#ffb81c' : '#ef4444' }}>{covTotal} %</span>
                </div>
              </div>
              {analysis.notes.length > 0 && (
                <ul className="muted small" style={{ margin: '8px 0 0', paddingLeft: 16 }}>
                  {analysis.notes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              )}
            </div>
          )}
        </aside>

        <div className="viewport">
          <div className="view-tabs no-print">
            <button className={`btn ${viewTab === '3d' ? 'on' : ''}`} onClick={() => setViewTab('3d')}>Gemelo 3D</button>
            <button className={`btn ${viewTab === '2d' ? 'on' : ''}`} onClick={() => setViewTab('2d')}>Plano 2D · editor</button>
          </div>
          {viewTab === '2d' ? (
            <div className="plan-wrap">
              <PlanEditor
                plan={plan}
                analysis={analysis}
                tool={tool}
                onPlanChange={onPlanChange}
                onToast={showToast}
                selectedId={selectedId}
              />
            </div>
          ) : (
            <Scene3DClient
              plan={plan}
              analysis={analysis}
              showZones={showZones}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}
          {viewTab === '3d' && (
            <div className="hint">
              Arrastra para orbitar · rueda para zoom · clic derecho para desplazar · clic en un dispositivo para destacarlo
            </div>
          )}
          {viewTab === '2d' && (
            <div className="hint">
              Herramienta activa: <b>{TOOLS.find((t) => t.id === tool)?.label}</b> — {tool === 'room' ? 'arrastra para dibujar una sala' : tool === 'door' ? 'clic sobre un muro para la puerta' : tool === 'window' ? 'clic sobre un muro exterior para la ventana' : tool === 'erase' ? 'clic sobre apertura o sala para borrar' : 'cambia de herramienta arriba'}
            </div>
          )}
        </div>

        <aside className="panel right">
          <div>
            <div className="section-title">Propuesta ({devCount} dispositivos)</div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {devicesGrouped.map((d) => (
                <div
                  key={d.id}
                  className={`dev-row ${selectedId === d.id ? 'sel' : ''}`}
                  onClick={() => setSelectedId(selectedId === d.id ? null : d.id)}
                >
                  <span className="dev-dot" style={{ background: CATALOG[d.type].color }} />
                  <div>
                    <div className="dev-name">{CATALOG[d.type].name} <span className="muted">· {CATALOG[d.type].price} €</span></div>
                    <div className="dev-sub">
                      {d.type === 'pir' || d.type === 'cam_in' ? `${(roomById[d.roomId]?.name) || '—'} · ${d.why}` : d.type === 'contact' ? `${(roomById[d.roomId]?.name) || '—'} · ${d.ext ? 'acceso exterior' : 'interior'}` : d.type === 'cam_out' ? 'Acceso principal, exterior' : `${(roomById[d.roomId]?.name) || '—'} · ${d.why}`}
                    </div>
                  </div>
                </div>
              ))}
              {devCount === 0 && <p className="muted small">Pulsa «Analizar y proteger» tras dibujar el plano.</p>}
            </div>
          </div>

          {analysis && (
            <div>
              <div className="section-title">Cobertura por estancia</div>
              <div className="card">
                {plan.rooms.map((r) => {
                  const c = analysis.coverage.byRoom[r.id];
                  if (!c) return null;
                  return (
                    <div key={r.id} className="cov-row">
                      <span className="cov-name">{r.name}</span>
                      <div className="cov-bar"><div style={{ width: `${Math.round(c.pct * 100)}%` }} /></div>
                      <span className="cov-pct num">{r.kind === 'bano' ? 'contacto' : `${Math.round(c.pct * 100)} %`}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {quote && (
            <div>
              <div className="section-title">Presupuesto automático</div>
              <div className="card">
                {quote.lines.map((l) => (
                  <div key={l.type} className="quote-line">
                    <span>{l.name} <span className="muted">× {l.n}</span></span>
                    <span className="num">{l.subtotal.toFixed(0)} €</span>
                  </div>
                ))}
                <div className="quote-line">
                  <span>Instalación <span className="muted">× {quote.installN}</span></span>
                  <span className="num">{quote.installSubtotal.toFixed(0)} €</span>
                </div>
                <div className="quote-line">
                  <span className="muted">IVA (21 %) incl.</span>
                  <span className="num muted">{quote.vat.toFixed(0)} €</span>
                </div>
                <div className="quote-line total">
                  <span>Total</span>
                  <span className="num">{quoteTotal.toFixed(0)} €</span>
                </div>
                <p className="muted small" style={{ margin: '6px 2px 0' }}>Catálogo de ejemplo para el MVP.</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {toast && <div className="toast">{toast}</div>}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        plan={plan}
        analysis={analysis}
        quote={quote}
      />
    </div>
  );
}
