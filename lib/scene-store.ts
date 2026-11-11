// Shared between the DOM overlay and the WebGL scene. Plain mutable state: the scene reads it
// every frame, so nothing here needs to trigger React renders.
export const scene = {
  progress: 0,
  pointerX: 0,
  pointerY: 0,
  ready: false,
  invalidate: () => {},
};
