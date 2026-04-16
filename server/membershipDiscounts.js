/**
 * Member pricing from CustomerMembership.membership_tier (matches membership_type.name, e.g. "Silver Membership").
 * Platinum: 20% off tickets, food stands, and gift shop.
 * Gold: 5% tickets, 10% food stands, 20% gift shop. Silver: 5% tickets only.
 */

export function normalizeMembershipTier(membershipTierName) {
  if (!membershipTierName) return null;
  const s = String(membershipTierName).toLowerCase();
  if (s.includes('platinum')) return 'platinum';
  if (s.includes('gold')) return 'gold';
  if (s.includes('silver')) return 'silver';
  return null;
}

/** 1 = silver … 3 = platinum; 0 = unknown (not used for tiered pricing). */
export function membershipTierRank(name) {
  const t = normalizeMembershipTier(name);
  if (t === 'platinum') return 3;
  if (t === 'gold') return 2;
  if (t === 'silver') return 1;
  return 0;
}

/** @returns {{ tickets: number, food_stand: number, gift_shop: number }} fractions 0–1 */
export function discountRatesForTier(tier) {
  if (tier === 'platinum') {
    return { tickets: 0.2, food_stand: 0.2, gift_shop: 0.2 };
  }
  if (tier === 'gold') {
    return { tickets: 0.05, food_stand: 0.1, gift_shop: 0.2 };
  }
  if (tier === 'silver') {
    return { tickets: 0.05, food_stand: 0, gift_shop: 0 };
  }
  return { tickets: 0, food_stand: 0, gift_shop: 0 };
}

export function roundMoney(n) {
  return Math.round(Number(n) * 100) / 100;
}

/** Unit price after member discount. */
export function applyDiscountFraction(unitPrice, fraction) {
  const f = Number(fraction) || 0;
  if (f <= 0) return roundMoney(unitPrice);
  return roundMoney(Number(unitPrice) * (1 - f));
}
