import { Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Booking } from '../types/models';
import { cashAtVenue, onlineAmount } from './payment';

/** Venue, pitch and payment-reference text is user-controlled, so it must never be written into the HTML as markup. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatInvoiceDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatInvoiceTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (isNaN(h)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m ?? 0).padStart(2, '0')} ${period}`;
}

const METHOD_LABELS: Record<string, string> = {
  bkash: 'bKash', nagad: 'Nagad', card: 'Card', cash: 'Cash',
};

const STATUS_BADGES: Record<string, { label: string; bg: string; fg: string }> = {
  paid:     { label: 'PAID',     bg: '#dcfce7', fg: '#16a34a' },
  refunded: { label: 'REFUNDED', bg: '#ffedd5', fg: '#ea580c' },
  unpaid:   { label: 'UNPAID',   bg: '#fee2e2', fg: '#dc2626' },
  submitted: { label: 'UNDER REVIEW', bg: '#fef9c3', fg: '#a16207' },
};

export function buildInvoiceHtml(booking: Booking): string {
  const badge = STATUS_BADGES[booking.paymentStatus] ?? STATUS_BADGES.unpaid;
  const method = METHOD_LABELS[booking.paymentMethod] ?? booking.paymentMethod;
  // Staff without view_financials receive no fee split from the server: show the total only, never an invented 0 fee.
  const hasFeeSplit = typeof booking.platformFee === 'number';
  // A venue that takes part of the payment in cash: the invoice shows what was paid online and what is left for the ground.
  const cash = cashAtVenue(booking);
  const online = onlineAmount(booking);
  const pitchAmount = Math.max(0, (booking.totalAmount ?? 0) - (booking.platformFee ?? 0));
  const issued = new Date(booking.createdAt);
  const issuedText = isNaN(issued.getTime())
    ? ''
    : issued.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return `
    <html>
      <head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
      <body style="font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 32px; color: #1a1a1a;">
        <div style="max-width: 520px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 16px; overflow: hidden;">
          <div style="background: #16a34a; color: #fff; padding: 24px;">
            <table style="width: 100%;"><tr>
              <td>
                <h1 style="margin: 0; font-size: 22px;">Payment Invoice</h1>
                <p style="margin: 6px 0 0; opacity: 0.9; font-size: 13px;">Invoice #${escapeHtml(booking.bookingId)}${issuedText ? ` &middot; Issued ${issuedText}` : ''}</p>
              </td>
              <td style="text-align: right; vertical-align: top;">
                <span style="background: ${badge.bg}; color: ${badge.fg}; font-size: 12px; font-weight: bold; padding: 4px 12px; border-radius: 999px;">${badge.label}</span>
              </td>
            </tr></table>
          </div>
          <div style="padding: 24px;">
            <h2 style="margin: 0 0 4px; font-size: 18px;">${escapeHtml(booking.venueName)}</h2>
            <p style="margin: 0 0 20px; color: #666; font-size: 13px;">${escapeHtml(booking.venueAddress)}</p>

            <table style="width: 100%; font-size: 14px; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 0; color: #666;">Pitch</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(booking.pitchName ?? '-')}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Date</td><td style="padding: 6px 0; text-align: right;">${formatInvoiceDate(booking.date)}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Time</td><td style="padding: 6px 0; text-align: right;">${formatInvoiceTime(booking.startTime)} &ndash; ${formatInvoiceTime(booking.endTime)}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Payment Method</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(method)}${booking.paymentRef ? ` (${escapeHtml(booking.paymentRef)})` : ''}</td></tr>
            </table>

            <table style="width: 100%; font-size: 14px; border-collapse: collapse; background: #f9fafb; border-radius: 12px;">
              ${hasFeeSplit ? `<tr><td style="padding: 10px 16px; color: #666;">Pitch rental</td><td style="padding: 10px 16px; text-align: right;">BDT ${pitchAmount.toLocaleString()}</td></tr>
              <tr><td style="padding: 0 16px 10px; color: #666;">Platform fee</td><td style="padding: 0 16px 10px; text-align: right;">BDT ${Number(booking.platformFee ?? 0).toLocaleString()}</td></tr>` : ''}
              <tr>
                <td style="padding: 12px 16px; font-weight: bold; border-top: 1px solid #e5e5e5;">${cash > 0 ? 'Booking Total' : 'Total Paid'}</td>
                <td style="padding: 12px 16px; text-align: right; font-weight: bold; color: #16a34a; font-size: 18px; border-top: 1px solid #e5e5e5;">BDT ${Number(booking.totalAmount ?? 0).toLocaleString()}</td>
              </tr>
              ${cash > 0 ? `<tr><td style="padding: 10px 16px; color: #666;">Paid online</td><td style="padding: 10px 16px; text-align: right;">BDT ${online.toLocaleString()}</td></tr>
              <tr><td style="padding: 0 16px 12px; color: #666;">Pay in cash at the ground</td><td style="padding: 0 16px 12px; text-align: right; font-weight: bold;">BDT ${cash.toLocaleString()}</td></tr>` : ''}
            </table>

            <p style="margin: 20px 0 0; text-align: center; color: #999; font-size: 12px;">Thank you for booking with Eturf!</p>
          </div>
        </div>
      </body>
    </html>`;
}

export async function printBookingInvoice(booking: Booking): Promise<void> {
  try {
    await Print.printAsync({ html: buildInvoiceHtml(booking) });
  } catch (e: any) {
    // User dismissing the print dialog also rejects — only alert on real failures
    if (!String(e?.message ?? '').toLowerCase().includes('cancel')) {
      Alert.alert('Print failed', 'Could not print the invoice. Please try again.');
    }
  }
}

export async function shareBookingInvoice(booking: Booking): Promise<void> {
  try {
    const { uri } = await Print.printToFileAsync({ html: buildInvoiceHtml(booking) });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: `Invoice #${booking.bookingId}`,
      });
    } else {
      Alert.alert('Sharing unavailable', 'Sharing is not available on this device.');
    }
  } catch {
    Alert.alert('Share failed', 'Could not share the invoice. Please try again.');
  }
}
