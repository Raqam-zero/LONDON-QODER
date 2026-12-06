/**
 * Returns true only on primarily coarse-pointer (phone/tablet/touch-emulated) devices,
 * without falsely flagging hybrid Windows/macOS touchscreen laptops that have a mouse/trackpad.
 */
export function isTouchOnlyDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
}
