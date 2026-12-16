/**
 * What the player pays: the slot price, less any coupon, less any points they chose to spend. The server computes the
 * same number when the booking is made; this only has to match it for display. There is no "service charge" line:
 * the server charges none, so showing one made the checkout total differ from the booking's real total.
 */
export function checkoutTotal(opts: { fee: number; couponDiscount?: number; pointsDiscount?: number }): number {
  const fee = Math.max(0, Math.round(opts.fee || 0));
  const afterCoupon = Math.max(0, fee - Math.max(0, Math.round(opts.couponDiscount || 0)));
  return Math.max(0, afterCoupon - Math.max(0, Math.round(opts.pointsDiscount || 0)));
}

/** The price points are applied to: after the coupon, which the server takes off first. */
export function priceAfterCoupon(fee: number, couponDiscount?: number): number {
  return Math.max(0, Math.round(fee || 0) - Math.max(0, Math.round(couponDiscount || 0)));
}

export interface PointsPreview {
  enabled: boolean;
  availablePoints: number;
  takaPerPoint: number;
  pointsUsed: number;
  discount: number;
  payable: number;
}

/** Whether the "use my points" option is worth showing: spending is on and it would really save something. */
export function canOfferPoints(p: PointsPreview | null | undefined): p is PointsPreview {
  return !!p && p.enabled && p.pointsUsed > 0 && p.discount > 0;
}
