"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ProgressPoint } from "@/lib/progress";
import { SKILLS } from "@/lib/scores";
import { OptionGroup } from "./OptionGroup";

const VIEWS = ["overall", ...SKILLS] as const;
const TICKS = [5, 4, 3, 2, 1];

/** Scores over time, one skill at a time. Needs at least two points. */
export function ProgressChart({ points }: { points: ProgressPoint[] }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("overall");
  const [active, setActive] = useState<number | null>(null);

  const last = points.length - 1;
  const x = (i: number) => (i / last) * 100;
  const y = (score: number) => ((5 - score) / 4) * 100;
  const first = points[0].scores[view];
  const latest = points[last].scores[view];
  const shown = active === null ? null : points[active];

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last))));
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(last, Math.max(0, (current ?? last) + step)));
  }

  return (
    <div className="stack">
      <div className="skill above">
        <OptionGroup legend="Show" name="progress-view" options={VIEWS} value={view} onChange={setView} />
      </div>
      <p>
        <b className="skill">{view}</b> score: {first.toFixed(1)} in the first interview shown, {latest.toFixed(1)} in the latest.
      </p>
      <div>
        <div
          className="plot"
          role="group"
          aria-label={`Line chart of ${view} score, out of 5, by interview. Use the left and right arrow keys to read each one.`}
          tabIndex={0}
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onKeyDown={handleKey}
        >
          {TICKS.map((tick) => (
            <span className="tick soft" key={tick} style={{ top: `${y(tick)}%` }}>
              {tick}
            </span>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {TICKS.map((tick) => (
              <line key={tick} className="grid" x1="0" x2="100" y1={y(tick)} y2={y(tick)} />
            ))}
            {active !== null && <line className="cross" x1={x(active)} x2={x(active)} y1="0" y2="100" />}
            <polyline points={points.map((p, i) => `${x(i)},${y(p.scores[view])}`).join(" ")} />
          </svg>
          {points.map((p, i) => (
            <i key={p.id} className={i === active ? "dot on" : "dot"} style={{ left: `${x(i)}%`, top: `${y(p.scores[view])}%` }} />
          ))}
          {shown && active !== null && (
            <div
              className="tip"
              role="status"
              style={{
                left: `${x(active)}%`,
                top: `${y(shown.scores[view])}%`,
                transform: `translate(${-x(active)}%, ${shown.scores[view] > 3 ? "14px" : "calc(-100% - 14px)"})`,
              }}
            >
              <b>{shown.scores[view].toFixed(1)}</b> {shown.role}
              <br />
              <span className="soft">{shown.date}</span>
            </div>
          )}
        </div>
        <div className="ends soft">
          <span>{points[0].date}</span>
          <span>{points[last].date}</span>
        </div>
      </div>
      <details>
        <summary>See the numbers</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Interview</th>
                {VIEWS.map((name) => (
                  <th className="skill" key={name}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.role}, {p.date}
                  </td>
                  {VIEWS.map((name) => (
                    <td key={name}>{p.scores[name].toFixed(1)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
