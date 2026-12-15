// Minimal react-native stand-in: only what the logic modules import. Test-only.
export const alerts = [];
export const Alert = { alert: (...args) => { alerts.push(args); } };
