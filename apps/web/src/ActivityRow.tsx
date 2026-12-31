import {
  calculate, supplyWarnings,
  type Activity, type ItemId, type MarketItem, type Result, type SupplyWarning, type TradeMode,
} from "@copilot/core";
import { COINS, osrsRules } from "@copilot/osrs";
import { useId } from "react";
import { full, short, tone } from "./format.ts";
import { Icon } from "./Icon.tsx";
import { lookOf } from "./looks.ts";
import type { Market } from "./market.ts";
import type { SavedSetup } from "./store.ts";

type Items = ReadonlyMap<ItemId, MarketItem>;
const nameOf = (items: Items, id: ItemId) => (id === COINS ? "Coins" : (items.get(id)?.name ?? `Item ${id}`));

export const profitOf = (activity: Activity, setup: SavedSetup, trade: TradeMode, market: Market): Result =>
  calculate(activity, market.items, osrsRules, { ...setup, trade });

/** "Manual, Vouchers and plank sack" */
export function describe(activity: Activity, setup: SavedSetup): string {
  if (activity.level === 0) return "Custom activity";
  const way = activity.ways.find((w) => w.id === setup.way) ?? activity.ways[0];
  const extras = activity.options.flatMap((o) => {
    const choice = o.choices.find((c) => c.id === setup.options?.[o.id]);
    return choice && choice !== o.choices[0] ? [choice.name.toLowerCase()] : [];
  });
  return [way.name, ...extras].join(", ");
}

function Numbers({ activity, result }: { activity: Activity; result: Result }) {
  if (!result.ok) return <span className="v none">{result.reason === "missing-prices" ? "No price yet" : "Check speed"}</span>;
  const { profitPerAction, profitPerHour } = result.value;
  return (
    <>
      {/* The key restarts the flash when the price changes. */}
      <span key={profitPerAction} className={`v hit ${tone(profitPerAction)}`}>{short(profitPerAction, true)}<small>per {activity.unit}</small></span>
      <span className={`v ${tone(profitPerHour)}`}>{short(profitPerHour, true)}<small>per hour</small></span>
    </>
  );
}

export function ActivityRow(props: {
  activity: Activity; setup: SavedSetup; result: Result; pressed: boolean; note?: string; onClick: () => void;
  children?: React.ReactNode;
}) {
  const { activity, setup, result, pressed, note, onClick, children } = props;
  return (
    <li className={`rowx ${children ? "on" : ""}`}>
      <button type="button" className="sel tabular-nums" aria-pressed={pressed} onClick={onClick}>
        <Icon look={lookOf(activity)} />
        <span><b>{activity.name}</b><small>{note ?? describe(activity, setup)}</small></span>
        <Numbers activity={activity} result={result} />
      </button>
      {children}
    </li>
  );
}

function Warning({ warning, items }: { warning: SupplyWarning; items: Items }) {
  const name = nameOf(items, warning.item);
  return (
    <p className="warn">
      {warning.kind === "buy-limit"
        ? `The 4-hour buy limit on ${name} lasts ${full(warning.minutes)} minutes.`
        : `${name} may be hard to trade: this needs ${full(warning.perHour)} an hour, and only ${full(warning.dailyVolume)} traded in the last day.`}
    </p>
  );
}

export function Details(props: {
  activity: Activity; setup: SavedSetup; result: Result; items: Items;
  onSetup: (setup: SavedSetup) => void; onUp: (() => void) | undefined; onRemove: () => void;
}) {
  const { activity, setup, result, items, onSetup, onUp, onRemove } = props;
  const speedId = useId();
  const isCustom = activity.level === 0;
  const way = setup.way ?? activity.ways[0].id;
  const setSpeed = (text: string) => {
    const { actionsPerHour: _, ...rest } = setup;
    onSetup(text === "" ? rest : { ...rest, actionsPerHour: Number(text) });
  };
  return (
    <div className="det tabular-nums">
      {activity.ways.length > 1 && (
        <div className="seg" role="group" aria-label="How you do it">
          {activity.ways.map((w) => (
            <button key={w.id} type="button" className="btn" aria-pressed={w.id === way} onClick={() => onSetup({ ...setup, way: w.id })}>{w.name}</button>
          ))}
        </div>
      )}
      {!isCustom && <div className="opt">
        {activity.options.map((o) => (
          <label key={o.id} className="col-span-2">{o.name}
            <select value={setup.options?.[o.id] ?? o.choices[0].id}
              onChange={(e) => onSetup({ ...setup, options: { ...setup.options, [o.id]: e.target.value } })}>
              {o.choices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        ))}
        <label htmlFor={speedId} className="col-span-2">Your {activity.unit}s an hour
          <input id={speedId} type="number" min="1" inputMode="numeric" value={setup.actionsPerHour ?? ""}
            placeholder={result.ok ? full(result.value.actionsPerHour) : "Automatic"} onChange={(e) => setSpeed(e.target.value)} />
        </label>
      </div>}
      {result.ok ? (
        <>
          {result.value.lines.map((l) => (
            <div className="ln" key={l.side + l.item}>
              <span>{l.side === "makes" && "Get "}{full(l.quantity) === "0" || l.quantity % 1 ? l.quantity : full(l.quantity)} x {nameOf(items, l.item)}</span>
              <span>{l.side === "uses" ? "-" : "+"}{full(l.price * l.quantity)}</span>
            </div>
          ))}
          {result.value.tax > 0 && <div className="ln"><span>GE tax</span><span>-{full(result.value.tax)}</span></div>}
          <div className="ln t"><span>Profit per {activity.unit}</span><span>{full(result.value.profitPerAction)} gp</span></div>
          <div className="ln">
            <span>{full(result.value.actionsPerHour)} {activity.unit}s an hour</span>
            {result.value.xpPerHour > 0 && <span>{short(result.value.xpPerHour)} XP an hour</span>}
          </div>
          {supplyWarnings(result.value, items).map((w) => <Warning key={w.kind + w.item} warning={w} items={items} />)}
        </>
      ) : (
        <p className="warn" role="alert">
          {result.reason === "missing-prices"
            ? items.size === 0 ? "Waiting for live prices." : `No recent price for ${result.items.map((i) => nameOf(items, i)).join(", ")}.`
            : `Enter a speed from 1 to ${full(Math.floor(result.maxActionsPerHour))}. The game doesn't allow more than that.`}
        </p>
      )}
      <div className="act">
        <button type="button" className="btn" disabled={!onUp} onClick={onUp}>Move up</button>
        <button type="button" className="btn" onClick={onRemove}>{isCustom ? "Delete" : "Remove"}</button>
      </div>
    </div>
  );
}
