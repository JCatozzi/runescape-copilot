import type { Activity, ItemAmount, ItemName } from "@copilot/core";
import { COINS, osrsRules } from "@copilot/osrs";
import { useEffect, useState } from "react";
import { loadNames } from "./market.ts";

interface Line { key: number; name: string; quantity: string }
let nextKey = 0;
const blank = (): Line => ({ key: nextKey++, name: "", quantity: "1" });

const units = ["cast", "action", "kill", "run", "trip"];

function Lines({ title, lines, onChange, onSearch }: {
  title: string; lines: Line[]; onChange: (lines: Line[]) => void; onSearch: (text: string) => void;
}) {
  const edit = (key: number, change: Partial<Line>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...change } : l)));
  return (
    <fieldset>
      <legend>{title}</legend>
      {lines.map((l) => (
        <div className="it" key={l.key}>
          <input list="item-names" placeholder="Item name" aria-label="Item name" autoComplete="off" value={l.name}
            onChange={(e) => { edit(l.key, { name: e.target.value }); onSearch(e.target.value); }} />
          <input type="number" min="0.01" step="any" aria-label="Quantity" value={l.quantity}
            onChange={(e) => edit(l.key, { quantity: e.target.value })} />
        </div>
      ))}
      <button type="button" className="btn" onClick={() => onChange([...lines, blank()])}>Add another item</button>
    </fieldset>
  );
}

export function CustomForm({ onAdd }: { onAdd: (activity: Activity) => void }) {
  const [names, setNames] = useState<ItemName[]>([]);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("cast");
  const [perHour, setPerHour] = useState("1200");
  const [uses, setUses] = useState(() => [blank(), blank()]);
  const [makes, setMakes] = useState(() => [blank()]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let stopped = false;
    loadNames().then(
      (list) => { if (!stopped) setNames([{ id: COINS, name: "Coins" }, ...list.filter((i) => i.id !== COINS)]); },
      () => { if (!stopped) setMessage("The item list couldn't load. Open this tab again to retry."); },
    );
    return () => { stopped = true; };
  }, []);

  const text = search.trim().toLowerCase();
  const matches = text.length < 2 ? [] : names
    .filter((i) => i.name.toLowerCase().includes(text))
    .sort((a, b) => a.name.length - b.name.length)
    .slice(0, 25);

  const read = (lines: Line[]): ItemAmount[] =>
    lines.filter((l) => l.name.trim()).map((l) => {
      const found = names.find((i) => i.name.toLowerCase() === l.name.trim().toLowerCase());
      if (!found) throw new Error(`No tradeable item is called "${l.name.trim()}".`);
      const quantity = Number(l.quantity);
      if (!(quantity > 0)) throw new Error("Quantities must be above zero.");
      return { item: found.id, quantity };
    });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (names.length === 0) return setMessage("The item list is still loading. Try again in a moment.");
    try {
      const inputs = read(uses);
      const outputs = read(makes);
      if (!name.trim()) throw new Error("Give it a name.");
      if (outputs.length === 0) throw new Error("Add at least one item that it makes.");
      onAdd({
        id: `custom-${crypto.randomUUID()}`, gameId: osrsRules.gameId, name: name.trim(), skill: "Custom", level: 0,
        xpPerAction: 0, unit, inputs, outputs, options: [], sources: [],
        ways: [{ id: "own", name: "Your speed", intensity: "relaxed", ticksPerAction: 3600 / osrsRules.tickSeconds / Number(perHour) }],
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
  };

  return (
    <form className="mk" onSubmit={submit}>
      <p>Track any money-maker that isn't in Activities. Enter what it uses and makes, and we'll work out the profit from live prices.</p>
      <label>Name<input maxLength={40} required placeholder="Alching battlestaves" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>Measured per
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select>
        </label>
        <label>How many an hour
          <input type="number" min="1" max="100000" required value={perHour} onChange={(e) => setPerHour(e.target.value)} />
        </label>
      </div>
      <Lines title="Uses" lines={uses} onChange={setUses} onSearch={setSearch} />
      <Lines title="Makes" lines={makes} onChange={setMakes} onSearch={setSearch} />
      <datalist id="item-names">{matches.map((i) => <option key={i.id} value={i.name} />)}</datalist>
      <p className="text-base">For gold, such as an alch payout or a fee, use the item name Coins.</p>
      <p role="alert" className="min-h-6 text-[#ff0]">{message}</p>
      <button className="btn main">Add to favourites</button>
    </form>
  );
}
