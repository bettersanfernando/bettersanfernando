export interface Box {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const GAP = 8;
const MAX_LIFT = 160;

/**
 * How far up (px) a floating button must move to clear the controls beneath
 * it, or null when there is no clear spot within reach.
 */
export function launcherLift(
  button: Box,
  controls: readonly Box[]
): number | null {
  let lift = 0;
  // Each pass clears the highest control hit, so lift only ever grows.
  while (lift <= MAX_LIFT) {
    const hitTops = controls
      .filter(
        control =>
          control.left < button.right + GAP &&
          control.right > button.left - GAP &&
          control.top < button.bottom - lift + GAP &&
          control.bottom > button.top - lift - GAP
      )
      .map(control => control.top);
    if (hitTops.length === 0) return lift;
    lift = button.bottom + GAP - Math.min(...hitTops);
  }
  return null;
}
