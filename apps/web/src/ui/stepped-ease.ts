/** Easing that holds each step flat, so motion reads as frames instead of a smooth glide. */
export function steppedEase(steps: number): (progress: number) => number {
  return (progress) => Math.floor(progress * steps) / steps;
}
