// Payout destination and conversion rules for matter points.
//
// Money always comes from the Zeroone source; this app only records a request
// and the reference the user has to show. Nothing here moves funds, so there is
// a single place to change the destination if it ever changes.

export const ZEROONE_SOURCE = 'Zeroone';

export const PAYOUT_GATEWAY = '8837067830@ptyes';

export const PAYOUT_BANK = {
  accountNumber: '37910572062',
  ifsc: 'SBIN0009446',
  bankName: 'State Bank of India',
};

// One matter point is worth one rupee. Points are never destroyed on the
// device: a request only stores what is owed, and the balance stays visible.
export const RUPEES_PER_POINT = 1;

// A request has to convert to at least a whole rupee.
export const MIN_WITHDRAW_POINTS = 1;

export const WITHDRAW_STATUS = {
  requested: 'Requested',
  paid: 'Paid',
};

/** Deep link that opens the payer's UPI app with the amount prefilled. */
export function getUpiPayLink({ gateway = PAYOUT_GATEWAY, amount } = {}) {
  const rupees = getPayoutAmount(amount);
  const query = [`pa=${encodeURIComponent(gateway)}`];
  if (rupees > 0) {
    query.push(`am=${rupees}`);
  }
  return `upi://pay?${query.join('&')}`;
}

export const PAYOUT_DESTINATION = {
  gateway: PAYOUT_GATEWAY,
  source: ZEROONE_SOURCE,
  bankAccountNumber: PAYOUT_BANK.accountNumber,
  ifsc: PAYOUT_BANK.ifsc,
  bankName: PAYOUT_BANK.bankName,
};

/** Points -> rupee amount. Whole rupees only, so a transfer stays readable. */
export function getPayoutAmount(points) {
  if (!Number.isFinite(points) || points <= 0) {
    return 0;
  }
  return Math.floor(points * RUPEES_PER_POINT);
}

const RUPEES = '\u20b9';

function groupIndianDigits(amount) {
  const digits = String(Math.floor(amount));
  if (digits.length <= 3) {
    return digits;
  }
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  const grouped = head.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${grouped},${tail}`;
}

/** Rupee text written the Indian way: 1,23,456. */
export function formatRupees(amount) {
  return `${RUPEES}${groupIndianDigits(getPayoutAmount(amount))}`;
}

/**
 * Validates a request without touching the point balance. Returns a message
 * instead, so the screen can say why nothing was sent.
 */
export function validateWithdrawRequest({ pointsAvailable, pointsRequested }) {
  const requested = Number(pointsRequested);
  const available = Math.floor(Number(pointsAvailable) || 0);

  if (!Number.isFinite(requested) || requested <= 0) {
    return { ok: false, message: 'Enter how many points to withdraw.' };
  }
  if (!Number.isInteger(requested)) {
    return { ok: false, message: 'Use whole points only.' };
  }
  if (requested < MIN_WITHDRAW_POINTS) {
    return { ok: false, message: 'The smallest request is 1 point.' };
  }
  if (requested > available) {
    return {
      ok: false,
      message: `You have ${available} points, so request ${available} or fewer.`,
    };
  }
  return { ok: true, message: null };
}

function buildReference(date, random) {
  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('');
  return `ZO-${stamp}-${String(random).padStart(4, '0')}`;
}

/**
 * Builds a request to show the user. The reference is made with the same rule
 * everywhere so two devices cannot mint the same-looking reference by accident.
 */
export function createWithdrawRequest({
  pointsRequested,
  now = new Date(),
  random = Math.floor(Math.random() * 10000),
  id = `${now.getTime()}-${Math.floor(Math.random() * 1000)}`,
}) {
  const points = Math.floor(Number(pointsRequested) || 0);
  return {
    id,
    reference: buildReference(now, random),
    points,
    amount: getPayoutAmount(points),
    status: WITHDRAW_STATUS.requested,
    createdAt: now.toISOString(),
    source: PAYOUT_DESTINATION.source,
    gateway: PAYOUT_DESTINATION.gateway,
    bankAccountNumber: PAYOUT_DESTINATION.bankAccountNumber,
    ifsc: PAYOUT_DESTINATION.ifsc,
  };
}

export function getDestinationLines(destination = PAYOUT_DESTINATION) {
  return [
    ['Money from', destination.source],
    ['Gateway', destination.gateway],
    ['Bank', `${destination.bankName} · ${destination.bankAccountNumber}`],
    ['IFSC', destination.ifsc],
  ];
}
