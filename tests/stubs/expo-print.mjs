export const calls = [];
export async function printAsync(o) { calls.push(['print', o]); }
export async function printToFileAsync(o) { calls.push(['file', o]); return { uri: 'file:///x.pdf' }; }
