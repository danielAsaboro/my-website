// Shared between the DOM overlay and the WebGL scene. Plain mutable state: the scene reads it
// every frame, so nothing here needs to trigger React renders.
export type HoverKind = "tape" | "cartridge" | null;

export const scene = {
  progress: 0,
  pointerX: 0,
  pointerY: 0,
  hoverKind: null as HoverKind,
  hoverIndex: -1,
  invalidate: () => {},
};

export function setHover(kind: HoverKind, index = -1) {
  scene.hoverKind = kind;
  scene.hoverIndex = index;
  scene.invalidate();
}
