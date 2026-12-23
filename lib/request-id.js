// Used to keep repeated submissions of the same form together.
export function newRequestId() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
}
