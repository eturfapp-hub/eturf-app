export const calls = [];
export async function isAvailableAsync() { return true; }
export async function shareAsync(...a) { calls.push(a); }
