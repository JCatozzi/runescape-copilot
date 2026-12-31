import type { Activity, Intensity, Profit } from "@copilot/core";
import { useEffect, useRef, useState } from "react";
import { full, short, tone } from "./format.ts";
import { lookOf } from "./looks.ts";
import type { Mood, World } from "./world.js";

const moods: Record<Intensity, Mood> = {
  relaxed: { top: "#2f7fd0", bot: "#bfe3f2", orb: "#fff3c4", dir: "#fff0cf", di: 3, hemi: 1.5, star: 0, rain: 0, fire: 7 },
  afk: { top: "#0a1036", bot: "#4c4f9c", orb: "#fff6d8", dir: "#a9baff", di: 1.5, hemi: 0.9, star: 1, rain: 0, fire: 20 },
  intense: { top: "#14262b", bot: "#587f78", orb: "#d5f5e4", dir: "#b4f2dd", di: 1.5, hemi: 0.95, star: 0, rain: 1, fire: 16 },
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  activity: Activity | undefined;
  profit: Profit | undefined;
  intensity: Intensity;
  /** Goes up when something worth celebrating happens. */
  parties: number;
  onAction: (activity: Activity, profit: Profit) => void;
}

/** The 3D scene, acting out the selected favourite at its real speed. */
export function Stage({ activity, profit, intensity, parties, onAction }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World>();
  const [done, setDone] = useState({ gp: 0, xp: 0 });
  const [drops, setDrops] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const latest = useRef({ activity, profit, onAction });
  useEffect(() => {
    latest.current = { activity, profit, onAction };
  });

  useEffect(() => {
    let stopped = false;
    import("./world.js")
      .then(({ buildWorld }) => {
        if (!stopped && canvas.current) setWorld(buildWorld(canvas.current, moods, calm));
      })
      .catch((error: unknown) => console.warn("3D scene unavailable:", error));
    return () => {
      stopped = true;
    };
  }, []);

  const id = activity?.id;
  useEffect(() => {
    const now = latest.current.activity;
    if (world && now) world.show({ skill: now.skill, style: intensity, look: lookOf(now) });
  }, [world, id, intensity]);
  useEffect(() => setDone({ gp: 0, xp: 0 }), [id]);
  useEffect(() => {
    if (parties > 0) world?.party();
  }, [world, parties]);

  const speed = profit?.actionsPerHour;
  useEffect(() => {
    if (!speed) return;
    let next = 0;
    const timer = setInterval(() => {
      const { activity: a, profit: p, onAction: report } = latest.current;
      if (document.hidden || !a || !p) return;
      setDone((d) => ({ gp: d.gp + p.profitPerAction, xp: d.xp + a.xpPerAction }));
      report(a, p);
      const at = world?.act();
      if (!at) return;
      const drop = {
        id: next++, x: at[0], y: at[1],
        text: a.xpPerAction ? `+${a.xpPerAction} XP` : `${short(p.profitPerAction, true)} gp`,
      };
      setDrops((all) => [...all.slice(-4), drop]);
    }, Math.max(250, 3_600_000 / speed));
    return () => clearInterval(timer);
  }, [world, id, speed]);

  return (
    <section className="view">
      <canvas ref={canvas} className="scene" aria-hidden="true" />
      {drops.map((d) => (
        <div key={d.id} className="drop tabular-nums" style={{ transform: `translate(${d.x}px, ${d.y}px)` }}
          onAnimationEnd={() => setDrops((all) => all.filter((x) => x.id !== d.id))}>
          {d.text}
        </div>
      ))}
      <div className="hud">
        <div>
          <h1>{activity?.name ?? "No favourites"}</h1>
          {activity && <p>{activity.level ? `Requires level ${activity.level} ${activity.skill}` : "Your own activity"}</p>}
        </div>
        {profit && (
          <div className="tabular-nums">
            <div className="big"><span className={tone(profit.profitPerHour)}>{short(profit.profitPerHour, true)}</span> gp/hr</div>
            <p>
              At this pace since you opened it: {short(done.gp, true)} gp{done.xp > 0 && ` and ${full(done.xp)} XP`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
