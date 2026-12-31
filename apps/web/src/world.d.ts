import type { Intensity } from "@copilot/core";
import type { Look } from "./looks.ts";

export interface World {
  show(scene: { skill: string; style: Intensity; look: Look }): void;
  /** Plays one action and returns where to show the XP drop. */
  act(): [number, number];
  party(): void;
}
export type Mood = Record<string, string | number>;
export function buildWorld(canvas: HTMLCanvasElement, moods: Record<Intensity, Mood>, calm: boolean): World;
