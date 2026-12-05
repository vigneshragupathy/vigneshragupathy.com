import { useState } from 'react';

type Val = number | [number, number];
export interface CompareRow {
  label: string;
  note?: string;
  before?: Val;
  after?: Val;
  /** Override the printed value, e.g. "under 1 s". */
  beforeText?: string;
  afterText?: string;
  /** Shown under the chart when the row is hovered, focused or tapped. */
  detail?: string;
}
export interface CompareView { name: string; rows: CompareRow[] }
interface Props {
  title: string;
  sub?: string;
  views: CompareView[];
  beforeLabel: string;
  afterLabel: string;
  hint?: string;
  source?: string;
}

const hi = (v?: Val) => (v === undefined ? 0 : Array.isArray(v) ? v[1] : v);
const lo = (v?: Val) => (v === undefined ? 0 : Array.isArray(v) ? v[0] : v);

/** Seconds as a short human duration: 9 s, 2.5 min, 18 min. */
export const fmtDur = (s: number) => {
  if (s < 90) return `${s} s`;
  const m = s / 60;
  return `${m < 10 ? +m.toFixed(1) : Math.round(m)} min`;
};
const fmtVal = (v: Val) => (Array.isArray(v) ? (v[1] < 300 ? `${v[0]} to ${v[1]} s` : `${fmtDur(v[0])} to ${fmtDur(v[1])}`) : fmtDur(v));

function Bar({ v, text, max, kind }: { v?: Val; text?: string; max: number; kind: 'before' | 'after' }) {
  if (v === undefined && !text) return null;
  const frac = max > 0 ? hi(v) / max : 0;
  const solid = hi(v) > 0 ? (lo(v) / hi(v)) * 100 : 100;
  return (
    <div className="cb-line">
      <span className={`cb-bar ${kind}`} style={{ width: `calc((100% - 104px) * ${frac.toFixed(4)})` }}>
        <span className="cb-solid" style={{ width: `${solid}%` }} />
      </span>
      <span className="cb-val">{text ?? (v !== undefined ? fmtVal(v) : '')}</span>
    </div>
  );
}

/**
 * Before/after bars on one shared time scale. Rows keep their order; a range is drawn solid up to its low end
 * and lighter up to its high end. Optional tabs switch between views of the same rows.
 */
export default function CompareBars({ title, sub, views, beforeLabel, afterLabel, hint, source }: Props) {
  const [tab, setTab] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const view = views[tab];
  const max = Math.max(...view.rows.flatMap((r) => [hi(r.before), hi(r.after)]));
  const detail = active !== null ? view.rows[active]?.detail : undefined;
  return (
    <figure className="chart cb">
      <figcaption>
        <strong>{title}</strong>
        {sub && <span className="chart-sub">{sub}</span>}
      </figcaption>
      <div className="cb-top">
        <div className="cb-legend">
          <span><i className="cb-swatch before" />{beforeLabel}</span>
          <span><i className="cb-swatch after" />{afterLabel}</span>
        </div>
        {views.length > 1 && (
          <div className="cb-tabs" role="tablist" aria-label="Which measure to show">
            {views.map((v, i) => (
              <button key={v.name} type="button" role="tab" aria-selected={i === tab} className={i === tab ? 'on' : ''}
                onClick={() => { setTab(i); setActive(null); }}>{v.name}</button>
            ))}
          </div>
        )}
      </div>
      <div className="cb-rows" onMouseLeave={() => setActive(null)}>
        {view.rows.map((r, i) => (
          <div key={r.label} className={`cb-row${active === i ? ' on' : ''}`} tabIndex={r.detail ? 0 : undefined}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
            <div className="cb-label">
              <strong>{r.label}</strong>
              {r.note && <span>{r.note}</span>}
            </div>
            <div className="cb-bars">
              <Bar v={r.before} text={r.beforeText} max={max} kind="before" />
              <Bar v={r.after} text={r.afterText} max={max} kind="after" />
            </div>
          </div>
        ))}
      </div>
      <p className="cb-detail" aria-live="polite">{detail ?? hint ?? ' '}</p>
      {source && <p className="cb-source">{source}</p>}
      <table className="sr-only">
        <caption>{title}{views.length > 1 ? `, ${view.name}` : ''}</caption>
        <thead><tr><th>Row</th><th>{beforeLabel}</th><th>{afterLabel}</th></tr></thead>
        <tbody>
          {view.rows.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td>{r.beforeText ?? (r.before !== undefined ? fmtVal(r.before) : 'none')}</td>
              <td>{r.afterText ?? (r.after !== undefined ? fmtVal(r.after) : 'none')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
