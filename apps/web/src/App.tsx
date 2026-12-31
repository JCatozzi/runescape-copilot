import type { Activity, Profit, TradeMode } from "@copilot/core";
import { COINS } from "@copilot/osrs";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityRow, describe, Details, profitOf } from "./ActivityRow.tsx";
import { CustomForm } from "./CustomForm.tsx";
import { full } from "./format.ts";
import { useMarket, type Market } from "./market.ts";
import { Stage } from "./Stage.tsx";
import { builtIn, useSaved, type Order, type SavedSetup } from "./store.ts";

type Tab = "favourites" | "activities" | "custom";
const tabs: [Tab, string][] = [["favourites", "Favourites"], ["activities", "Activities"], ["custom", "Custom"]];
interface Message { id: number; text: string; tone: "" | "good" | "bad" | "note" }

const itemsOf = (a: Activity): number[] =>
  [...a.inputs, ...a.outputs, ...a.options.flatMap((o) => o.choices.flatMap((c) => [...(c.addInputs ?? []), ...(c.addOutputs ?? [])]))]
    .map((x) => x.item).filter((id) => id !== COINS);

function PriceStatus({ market }: { market: Market }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (market.updatedAt === null) return <p>{market.failed ? "Can't reach live prices. Trying again every minute." : "Loading live prices."}</p>;
  const seconds = Math.max(0, Math.round((now - market.updatedAt) / 1000));
  const age = seconds < 120 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`;
  const old = market.failed || seconds > 300;
  return <p className={old ? "text-down" : ""}>{old ? "Prices may be out of date, last checked" : "Live prices, checked"} {age} ago</p>;
}

export function App() {
  const [saved, setSaved] = useSaved();
  const [tab, setTab] = useState<Tab>("favourites");
  const [picked, setPicked] = useState<string>();
  const [parties, setParties] = useState(0);
  const [log, setLog] = useState<Message[]>([{ id: 0, text: "Welcome to Copilot.", tone: "" }]);
  const nextId = useRef(1);
  const say = useCallback((text: string, tone: Message["tone"] = "") => {
    const id = nextId.current++;
    setLog((all) => [...all.slice(-5), { id, text, tone }]);
  }, []);

  const all = [...builtIn, ...saved.custom];
  const market = useMarket(all.flatMap(itemsOf));
  const priced = all.map((activity) => {
    const setup = saved.setups[activity.id] ?? {};
    return { activity, setup, result: profitOf(activity, setup, saved.trade, market) };
  });
  type Entry = (typeof priced)[number];
  const value = (e: Entry, order: Order) =>
    e.result.ok ? e.result.value[order === "action" ? "profitPerAction" : "profitPerHour"] : -Infinity;
  const by = (order: Order) => (a: Entry, b: Entry) => {
    const [x, y] = [value(a, order), value(b, order)];
    return x === y ? 0 : y - x;
  };

  let favourites = saved.favourites.flatMap((id) => priced.find((p) => p.activity.id === id) ?? []);
  if (saved.order !== "mine") favourites = favourites.sort(by(saved.order));
  const selected = favourites.find((f) => f.activity.id === picked) ?? favourites[0];
  const way = selected?.activity.ways.find((w) => w.id === selected.setup.way) ?? selected?.activity.ways[0];

  // Mention price changes on favourites in the chatbox.
  const before = useRef<Market["items"]>(new Map());
  const watched = [...new Set(favourites.flatMap((f) => (f.result.ok ? f.result.value.lines.map((l) => l.item) : [])))].join(",");
  useEffect(() => {
    if (before.current.size === 0 && market.items.size > 0) say("Live Grand Exchange prices loaded.", "note");
    for (const id of watched.split(",").map(Number)) {
      const [was, now] = [before.current.get(id)?.high, market.items.get(id)];
      if (was && now?.high && was !== now.high) say(`${now.name} ${now.high > was ? "rose" : "fell"} to ${full(now.high)} gp.`, "note");
    }
    before.current = market.items;
    // Only when new prices arrive, not when the favourites change.
  }, [market.items]);

  const setSetup = (id: string, setup: SavedSetup) => setSaved((s) => ({ ...s, setups: { ...s.setups, [id]: setup } }));
  const remove = (id: string) =>
    setSaved((s) => ({ ...s, favourites: s.favourites.filter((f) => f !== id) }));
  const deleteCustom = (id: string) => {
    setSaved((s) => ({ ...s, custom: s.custom.filter((a) => a.id !== id) }));
    remove(id);
  };
  const add = (activity: Activity) => {
    say(`${activity.name} added to your favourites.`, "note");
    setParties((n) => n + 1);
  };
  const moveUp = (id: string) => setSaved((s) => {
    const list = [...s.favourites];
    const at = list.indexOf(id);
    if (at > 0) [list[at - 1], list[at]] = [id, list[at - 1]!];
    return { ...s, favourites: list };
  });
  const onAction = useCallback((a: Activity, p: Profit) => {
    const gp = p.profitPerAction;
    say(`${a.name}. ${gp < 0 ? "Loss" : "Profit"}: ${full(Math.abs(gp))} gp.`, gp < 0 ? "bad" : "good");
  }, [say]);

  return (
    <div className="app">
      <Stage activity={selected?.activity} profit={selected?.result.ok ? selected.result.value : undefined}
        intensity={way?.intensity ?? "relaxed"} parties={parties} onAction={onAction} />

      <main className="side stone">
        <strong className="text-[32px] font-normal text-accent">Copilot</strong>
        <div className="tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="panel" onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <div className="pan" id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "favourites" && (
            <>
              <div className="opt">
                <label>Order
                  <select value={saved.order} onChange={(e) => setSaved((s) => ({ ...s, order: e.target.value as Order }))}>
                    <option value="mine">My order</option>
                    <option value="hour">Profit per hour</option>
                    <option value="action">Profit per cast</option>
                  </select>
                </label>
                <label>Trading
                  <select value={saved.trade} onChange={(e) => setSaved((s) => ({ ...s, trade: e.target.value as TradeMode }))}>
                    <option value="instant">Instant offers</option>
                    <option value="patient">Patient offers</option>
                  </select>
                </label>
              </div>
              {favourites.length === 0 && <p>No favourites yet. Open Activities to add some.</p>}
              <ul>
                {favourites.map(({ activity, setup, result }, i) => {
                  const on = activity.id === selected?.activity.id;
                  return (
                    <ActivityRow key={activity.id} activity={activity} setup={setup} result={result} pressed={on} onClick={() => setPicked(activity.id)}>
                      {on && (
                        <Details activity={activity} setup={setup} result={result} items={market.items}
                          onSetup={(next) => setSetup(activity.id, next)}
                          onUp={saved.order === "mine" && i > 0 ? () => moveUp(activity.id) : undefined}
                          onRemove={() => (activity.level === 0 ? deleteCustom : remove)(activity.id)} />
                      )}
                    </ActivityRow>
                  );
                })}
              </ul>
            </>
          )}
          {tab === "activities" && (
            <>
              <p className="mb-2">Best profit per hour first, using the setup you picked for each. Select one to add it to your favourites.</p>
              <ul>
                {[...priced].sort(by("hour")).map(({ activity, setup, result }) => {
                  const on = saved.favourites.includes(activity.id);
                  return (
                    <ActivityRow key={activity.id} activity={activity} setup={setup} result={result} pressed={on}
                      note={on ? "In favourites" : describe(activity, setup)}
                      onClick={() => {
                        if (on) return remove(activity.id);
                        setSaved((s) => ({ ...s, favourites: [...s.favourites, activity.id] }));
                        add(activity);
                      }} />
                  );
                })}
              </ul>
            </>
          )}
          {tab === "custom" && (
            <CustomForm onAdd={(activity) => {
              setSaved((s) => ({ ...s, custom: [...s.custom, activity], favourites: [activity.id, ...s.favourites] }));
              setPicked(activity.id);
              setTab("favourites");
              add(activity);
            }} />
          )}
        </div>
        <PriceStatus market={market} />
      </main>

      <section className="chat" aria-label="Messages">
        <div className="log tabular-nums">{log.map((m) => <div key={m.id} className={m.tone}>{m.text}</div>)}</div>
        <p className="note-line">Prices from the OSRS Wiki, after Grand Exchange tax. Not affiliated with Jagex.</p>
      </section>
    </div>
  );
}
