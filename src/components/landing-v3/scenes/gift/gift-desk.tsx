/**
 * The venue's window in the gift hand-over: the form, the hand-over tiles, the register and the year's
 * shelf. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Markup only. The film (gift-handover.tsx) writes every state on the data-* hooks; styles are in
 * gift-handover.css (.gh-desk). Drawn for the page at real size: a plain window with a title strip, no app
 * sidebar and no second Signal Studio mark.
 */
import { CODE, MESSAGE, PLAN_INDEX, PLAN_ROW, REGISTER, VENUE, YEAR, qrModules, squares, tally } from "./gift-data";

function Qr() {
  const q = qrModules();
  const cells = [];
  for (let r = 0; r < q.length; r++) for (let c = 0; c < q.length; c++) if (q[r][c]) cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" />);
  return (
    <svg className="gh-qr-svg" viewBox={`-1 -1 ${q.length + 2} ${q.length + 2}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {cells}
    </svg>
  );
}

export function GiftDesk() {
  const before = squares("before");
  const t = tally("before");
  const rows = Array.from({ length: YEAR.total / 10 }, (_, r) => before.slice(r * 10, r * 10 + 10));
  return (
    <div className="gh-desk" data-desk="">
      <div className="gh-bar">
        <span className="gh-bar-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="gh-bar-t">{VENUE}</span>
        <span className="gh-clock">
          <span className="gh-clock-k">At the desk</span>
          <b data-clock="">0:00</b>
        </span>
      </div>
      <div className="gh-desk-body" data-dim="">
        <div className="gh-main">
          <div className="gh-col">
            <div className="gh-form" data-layer="form">
              <p className="gh-k">Give a plan · 24 of 80</p>
              <div className="gh-fl">
                <span className="gh-lab">Who is it for</span>
                <span className="gh-field" data-field="names">
                  <span className="gh-val" data-val="" />
                  <i className="gh-caret" />
                  <span className="gh-ph">Like Orla &amp; Conor</span>
                </span>
              </div>
              <div className="gh-fl">
                <span className="gh-lab">Their wedding date</span>
                <span className="gh-field" data-field="date">
                  <span className="gh-val" data-val="" />
                  <i className="gh-caret" />
                  <span className="gh-ph">Like 10 June 2028</span>
                </span>
              </div>
              <span className="gh-give" data-btn="make">
                Make their plan
              </span>
            </div>
            <div className="gh-hand" data-layer="hand">
              <p className="gh-k">Hand it over</p>
              <div className="gh-tile gh-tile-msg" data-tile="">
                <p className="gh-msg">{MESSAGE}</p>
                <span className="gh-copy" data-btn="copy">
                  <span className="gh-copy-a">Copy message</span>
                  <span className="gh-copy-b">
                    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                      <path d="M2 6.4 4.8 9 10 3" />
                    </svg>
                    Copied
                  </span>
                </span>
              </div>
              <div className="gh-tile-row">
                <div className="gh-tile gh-tile-code" data-tile="">
                  <span className="gh-tile-k">Their code</span>
                  <span className="gh-code">{CODE}</span>
                </div>
                <div className="gh-tile gh-tile-qr" data-tile="">
                  <Qr />
                </div>
              </div>
            </div>
          </div>
          <div className="gh-slot" data-slot="desk">
            <i className="gh-pool" data-pool="desk" />
          </div>
          <div className="gh-reg" data-layer="reg">
            <p className="gh-k">Your register</p>
            <ul className="gh-rows">
              {REGISTER.map((r) => (
                <li key={r.names} className={`gh-row${r.isNew ? " is-new" : ""}`} data-row={r.isNew ? "new" : undefined}>
                  <span className="gh-row-n">
                    <b>{r.names}</b>
                    <span>{r.wedding}</span>
                  </span>
                  {r.isNew ? (
                    <span className="gh-row-s gh-flip">
                      <span data-s="not">{r.status}</span>
                      <span data-s="started">{r.started}</span>
                    </span>
                  ) : (
                    <span className={`gh-row-s${r.status.startsWith("Started") ? " is-on" : ""}`}>{r.status}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="gh-shelf">
          <p className="gh-k">Your plans this year</p>
          <div className="gh-fig">
            <span className="gh-fig-n" data-fig="">
              <span>{String(t.left).slice(0, 1)}</span>
              <span className="gh-roll">
                <span data-roll="old">{String(t.left).slice(1)}</span>
                <span data-roll="new">{String(t.left - 1).slice(1)}</span>
              </span>
            </span>
            <span className="gh-fig-u">left of 80</span>
          </div>
          <div className="gh-grid" data-grid="">
            {rows.map((row, r) => (
              <div className={`gh-gr${r === PLAN_ROW ? " is-plan" : ""}`} key={r}>
                {row.map((s, c) => {
                  const i = r * 10 + c;
                  return (
                    <i key={i} className={`gh-sq is-${s}`} data-sq={i === PLAN_INDEX ? "plan" : undefined}>
                      {i === PLAN_INDEX ? <i className="gh-ring" /> : null}
                    </i>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="gh-legend">
            <span>
              <i className="gh-sw is-started" />
              Started <b data-n="started">{t.started}</b>
            </span>
            <span>
              <i className="gh-sw is-given" />
              Not started <b data-n="outlined">{t.outlined}</b>
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
