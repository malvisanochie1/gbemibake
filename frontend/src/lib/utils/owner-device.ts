const OWNER_DEVICE_KEY = 'gb-owner-device';

/**
 * Remembers that the owner has signed in on this browser, so the voice
 * assistant can use the owner's no-limit route. This only picks the route:
 * the server still checks the owner's session cookie on every call.
 */
export function markOwnerDevice(isOwner: boolean): void {
  try {
    if (isOwner) window.localStorage.setItem(OWNER_DEVICE_KEY, '1');
    else window.localStorage.removeItem(OWNER_DEVICE_KEY);
  } catch {
    // Storage can be unavailable (private mode); the public route still works.
  }
}

export function isOwnerDevice(): boolean {
  try {
    return window.localStorage.getItem(OWNER_DEVICE_KEY) === '1';
  } catch {
    return false;
  }
}
