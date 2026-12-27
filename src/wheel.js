// Match the existing line and page units before applying wheel-only gain.
// Keyboard, touch, autoplay and direct seeks use their own distances.
export const wheelGain = .5

export function wheelPixels(event) {
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
  return event.deltaY * unit
}
