import type { Activity } from "@copilot/core";

/** Icon, its colour, what stands in the scene, and that thing's colour. */
export type Look = [icon: "plank" | "coins", color: string, scene: "tree" | "rock", sceneColor: string];

const woods: Record<string, [plank: string, leaves: string]> = {
  normal: ["#c79a5b", "#5f9a45"],
  oak: ["#b8864a", "#6f8f3a"],
  teak: ["#a8763e", "#4f9a5a"],
  mahogany: ["#a5533a", "#3f8f4a"],
  camphor: ["#d3b27a", "#7fae4e"],
  ironwood: ["#6f6a66", "#4a6f6a"],
  rosewood: ["#b0455a", "#c25a7a"],
};

export function lookOf(activity: Activity): Look {
  const wood = woods[activity.id.replace("plank-make-", "")];
  return wood ? ["plank", wood[0], "tree", wood[1]] : ["coins", "#ffcc33", "rock", "#e04fd0"];
}
