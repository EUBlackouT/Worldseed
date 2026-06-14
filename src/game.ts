import { defaultState, loadState } from "./state";
import { getDerived } from "./engine";
import type { Derived, GameState } from "./types";

/** Global game singleton — state plus cached derived stats. */
export const G: { state: GameState; d: Derived } = (() => {
  const state = loadState() ?? defaultState();
  return { state, d: getDerived(state) };
})();

export function refreshDerived(): void {
  G.d = getDerived(G.state);
}
