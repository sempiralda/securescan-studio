'use client';

import { CATALOG, ROOM_LABELS } from '../lib/catalog';

export default function ReportModal({ open, onClose, plan, analysis, quote }) {
  if (!open || !analysis || !quote) return null;
  const { stats, coverage, notes } = analysis;
  const roomName = (id) => {
    const r = plan.rooms.find((x) => x.id === id);
    return r ? r.name : '—';
  };

  const devicesByType = {};
  for (const d of analysis.devices) {
    devicesByType[d.type] = devicesByType[d.type] || [];
    devicesByType[d.type].push(d);
  }

  const fmt = (n) => `${n.toFixed(2)} €`;
  const fmt0 = (n) => `${n.toFixed(0)} €`;

  return (
    <div className="report-overlay" onClick={onClose}>
      <div className="report-modal report-print" onClick={(e) => e.stopPropagation()}>
        <div className="report-head no-print">
          <div>
            <div className="kicker">INFORME DE SEGURIDAD</div>
            <h2>Propuesta de protección · Vivienda de {stats.area.toFixed(1)} m²</h2>
          </div>
          <div className="report-actions">
            <button className="btn" onClick={() => window.print()}>Imprimir</button>
            <button className="btn btn-primary" onClick={onClose}>Cerrar</button>
          </div>
        </div>

        <section className="report-section">
          <h3>1. Resumen de la vivienda</h3>
          <div className="report-grid">
            <div className="stat"><span className="num">{stats.area.toFixed(1)}</span> m² construidos</div>
            <div className="stat"><span className="num">{stats.rooms}</span> estancias</div>
            <div className="stat"><span className="num">{stats.extDoors}</span> puertas exteriores</div>
            <div className="stat"><span className="num">{stats.windows}</span> ventanas</div>
            <div className="stat"><span className="num">{stats.intDoors}</span> puertas interiores</div>
            <div className="stat"><span className="num">{Math.round(coverage.total * 100)} %</span> cobertura interior</div>
          </div>
          <p className="muted">Sin sistema de alarma, los {stats.accessPoints} puntos de acceso exteriores quedarían sin supervisión y el 100 % de la superficie interior sin detección. La propuesta siguiente los cubre.</p>
        </section>

        <section className="report-section">
          <h3>2. Dispositivos recomendados</h3>
          <table className="report-table">
            <thead>
              <tr><th>Dispositivo</th><th>Ubicación</th><th>Motivo</th><th>Importe</th></tr>
            </thead>
            <tbody>
              {analysis.devices.map((d) => (
                <tr key={d.id}>
                  <td style={{ color: CATALOG[d.type].color, fontWeight: 600 }}>{CATALOG[d.type].name}</td>
                  <td>{d.type === 'pir' || d.type === 'siren' || d.type === 'hub' || d.type === 'cam_in' ? roomName(d.roomId) : d.type === 'cam_out' ? 'Exterior (acceso principal)' : roomName(d.roomId)}</td>
                  <td className="muted">{d.why}</td>
                  <td className="num">{fmt0(CATALOG[d.type].price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="report-section">
          <h3>3. Cobertura por estancia</h3>
          <div className="cov-list">
            {plan.rooms.map((r) => {
              const c = coverage.byRoom[r.id];
              if (!c) return null;
              return (
                <div key={r.id} className="cov-row">
                  <span className="cov-name">{r.name}</span>
                  <div className="cov-bar"><div style={{ width: `${Math.round(c.pct * 100)}%` }} /></div>
                  <span className="num cov-pct">{Math.round(c.pct * 100)} %</span>
                </div>
              );
            })}
          </div>
          {notes && notes.length > 0 && (
            <ul className="report-notes">
              {notes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          )}
        </section>

        <section className="report-section">
          <h3>4. Presupuesto orientativo</h3>
          <table className="report-table">
            <thead><tr><th>Concepto</th><th>Uds.</th><th>Precio</th><th>Subtotal</th></tr></thead>
            <tbody>
              {quote.lines.map((l) => (
                <tr key={l.type}>
                  <td>{l.name}</td>
                  <td className="num">{l.n}</td>
                  <td className="num">{fmt0(l.unit)}</td>
                  <td className="num">{fmt0(l.subtotal)}</td>
                </tr>
              ))}
              <tr>
                <td>Instalación y puesta en marcha</td>
                <td className="num">{quote.installN}</td>
                <td className="num">{fmt0(quote.installPrice)}</td>
                <td className="num">{fmt0(quote.installSubtotal)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr><td colSpan={3}>Base imponible</td><td className="num">{fmt(quote.net)}</td></tr>
              <tr><td colSpan={3}>IVA (21 %)</td><td className="num">{fmt(quote.vat)}</td></tr>
              <tr className="total"><td colSpan={3}>Total</td><td className="num">{fmt(quote.total)}</td></tr>
            </tfoot>
          </table>
          <p className="muted small">Catálogo y precios de ejemplo para el MVP de SecureScan. En producción se sustituirían por el catálogo real del instalador u operador.</p>
        </section>
      </div>
    </div>
  );
}
