/**
 * Online payment helpers (D-22). Players pay by bKash or Nagad and send eTurf the transaction ID; an admin checks it
 * against the money received before the booking is confirmed. A venue set to "half" takes about half online and the
 * rest in cash at the ground, and the online part is never less than eTurf's commission.
 *
 * Pure functions only, so they can be tested without React Native.
 */

/** What the server returns for where to send the online payment. */
export interface PaymentInstructions {
  /** Only methods with a receiving number set up; empty means online booking is switched off. */
  methods: { method: 'bkash' | 'nagad'; label: string; number: string }[];
  /** A short note from the admin shown beside the number. */
  instructions: string;
  /** How many hours an admin has to check a submitted payment. */
  reviewHours: number;
}

/** bKash and Nagad transaction IDs are short letters-and-digits codes, for example 8N7A6D5EE7. The server enforces the same rule. */
const TRX_ID = /^[A-Za-z0-9]{6,20}$/;

export function normalizeTrxId(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidTrxId(value: string): boolean {
  return TRX_ID.test(value.trim());
}

interface Amounts {
  totalAmount: number;
  /** Absent on bookings made before deposits existed: the whole price was paid online. */
  depositAmount?: number;
  balanceDue?: number;
}

/** What the player pays online now. */
export function onlineAmount(b: Amounts): number {
  return b.depositAmount ?? b.totalAmount;
}

/** What the player pays in cash at the ground. */
export function cashAtVenue(b: Amounts): number {
  return b.balanceDue ?? 0;
}

/**
 * A rough split for the checkout screen, before the booking exists. The server decides the exact amount (it also makes
 * sure the online part covers eTurf's commission), and the payment screen then shows that exact figure.
 */
export function estimateSplit(total: number, policy: 'full' | 'half' | undefined): { online: number; cash: number } {
  if (policy !== 'half' || total <= 0) return { online: Math.max(0, total), cash: 0 };
  const online = Math.ceil(total / 2);
  return { online, cash: total - online };
}

export type PaymentPhase =
  | 'pay' // reserved, waiting for the player to pay and send the transaction ID
  | 'retry' // an admin could not match the last ID: the player can send a correct one
  | 'review' // an ID was sent and is waiting to be checked
  | 'done' // confirmed (or played)
  | 'closed'; // cancelled or released

export function paymentPhase(b: { status: string; paymentStatus: string; paymentNote?: string }): PaymentPhase {
  if (b.status === 'cancelled') return 'closed';
  if (b.status === 'confirmed' || b.status === 'completed') return 'done';
  if (b.paymentStatus === 'submitted') return 'review';
  return b.paymentNote ? 'retry' : 'pay';
}

/** The label and badge colour for a booking in a list. */
export function bookingBadge(b: { status: string; paymentStatus: string; paymentNote?: string }): {
  label: string;
  variant: 'confirmed' | 'pending' | 'cancelled' | 'completed';
} {
  if (b.status === 'completed') return { label: 'Completed', variant: 'completed' };
  switch (paymentPhase(b)) {
    case 'done': return { label: '● Confirmed', variant: 'confirmed' };
    case 'review': return { label: 'Payment under review', variant: 'pending' };
    case 'retry': return { label: 'Payment not verified', variant: 'pending' };
    case 'pay': return { label: 'Awaiting payment', variant: 'pending' };
    default: return { label: 'Cancelled', variant: 'cancelled' };
  }
}

/** One line telling a player what is left to pay at the ground, or an empty string when nothing is. */
export function cashNote(b: Amounts): string {
  const cash = cashAtVenue(b);
  return cash > 0 ? `Pay BDT ${cash.toLocaleString('en-BD')} in cash at the ground` : '';
}

/** The time a reserved slot is held until, for example "6:45 PM"; empty when unknown or already past. */
export function holdUntil(expiry: string | Date | undefined, now: Date = new Date()): string {
  if (!expiry) return '';
  const d = new Date(expiry);
  if (Number.isNaN(d.getTime()) || d.getTime() <= now.getTime()) return '';
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`;
}
