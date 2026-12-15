/** Amounts are whole taka. A missing amount (the server withholds it from some roles) is shown as a dash, never as 0. */
export function formatTaka(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return `৳${amount.toLocaleString()}`;
}
