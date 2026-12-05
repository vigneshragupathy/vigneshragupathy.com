import { useEffect, useRef, useState } from 'react';

interface Props {
  title: string;
  sub?: string;
  /** Seconds a runner needs before it can take a job. */
  slowStart: number;
  fastStart: number;
  /** Seconds the job itself runs. */
  job: number;
  slowLabel: string;
  fastLabel: string;
  /** Real seconds one loop of the animation takes. */
  playSeconds?: number;
}

interface Seg { kind: 'start' | 'work'; from: number; to: number }

/** What one runner slot has done by time t: start, run a job, start again, and so on. */
function timeline(start: number, job: number, t: number) {
  const cycle = start + job;
  const segs: Seg[] = [];
  for (let c = 0; c * cycle < t; c++) {
    const s0 = c * cycle;
    segs.push({ kind: 'start', from: s0, to: Math.min(t, s0 + start) });
    if (t > s0 + start) segs.push({ kind: 'work', from: s0 + start, to: Math.min(t, s0 + cycle) });
  }
  const done = Math.floor(t / cycle);
  const into = t - done * cycle;
  return { segs, done, phase: into < start ? 'starting' : 'running a job' };
}

/**
 * Two runner slots side by side on the same clock. The slow one is still starting while the fast one
 * finishes job after job. Plays by itself when it scrolls into view, then loops. Stops at the end state for reduced motion.
 */
export default function RunnerRace({ title, sub, slowStart, fastStart, job, slowLabel, fastLabel, playSeconds = 9 }: Props) {
  const total = slowStart + job;
  const [t, setT] = useState(total);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, t0 = 0, visible = false;
    const hold = 2.5; // real seconds to rest on the end state before the next loop
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const real = ((now - t0) / 1000) % (playSeconds + hold);
      setT(Math.min(total, (real / playSeconds) * total));
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) { t0 = 0; raf = requestAnimationFrame(tick); }
    }, { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [total, playSeconds]);

  const lanes = [
    { name: slowLabel, start: slowStart },
    { name: fastLabel, start: fastStart },
  ].map((l) => ({ ...l, ...timeline(l.start, job, t), end: timeline(l.start, job, total).done }));
  const finished = t >= total;

  return (
    <figure className="chart rr" ref={ref}>
      <figcaption>
        <strong>{title}</strong>
        {sub && <span className="chart-sub">{sub}</span>}
      </figcaption>
      <div className="rr-top">
        <div className="cb-legend">
          <span><i className="cb-swatch before" />starting</span>
          <span><i className="cb-swatch after" />running a job</span>
        </div>
        <span className="rr-clock" aria-hidden="true">{Math.floor(t)} s</span>
      </div>
      {lanes.map((l) => (
        <div className="rr-lane" key={l.name}>
          <div className="pl-head">
            <strong>{l.name}</strong>
            <span>{finished ? `${l.start} s to start, every time` : l.phase}</span>
          </div>
          <div className="rr-track" aria-hidden="true">
            {l.segs.map((s, i) => (
              <span key={i} className={`rr-seg ${s.kind}`}
                style={{ left: `${(s.from / total) * 100}%`, width: `${((s.to - s.from) / total) * 100}%` }} />
            ))}
          </div>
          <p className="pl-out"><b className="rr-count">{l.done}</b> {l.done === 1 ? 'job' : 'jobs'} finished</p>
        </div>
      ))}
      <p className="sr-only">
        In {total} seconds, one {lanes[0].name.toLowerCase()} finishes {lanes[0].end} job and one {lanes[1].name.toLowerCase()} finishes {lanes[1].end}.
      </p>
    </figure>
  );
}
