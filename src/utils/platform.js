export function isNativePlatform() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}
