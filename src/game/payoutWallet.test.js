const { describe, it, expect } = require('@jest/globals');
const {
  PAYOUT_DESTINATION,
  createWithdrawRequest,
  formatRupees,
  getDestinationLines,
  getPayoutAmount,
  getUpiPayLink,
  validateWithdrawRequest,
} = require('./payoutWallet');

describe('payout destination', () => {
  it('pays from Zeroone through the gateway into the bank account', () => {
    expect(PAYOUT_DESTINATION.source).toBe('Zeroone');
    expect(PAYOUT_DESTINATION.gateway).toBe('8837067830@ptyes');
    expect(PAYOUT_DESTINATION.bankAccountNumber).toBe('37910572062');
    expect(PAYOUT_DESTINATION.ifsc).toBe('SBIN0009446');
  });

  it('lists every destination line without dropping the source', () => {
    const labels = getDestinationLines().map(([label]) => label);
    expect(labels).toEqual(['Money from', 'Gateway', 'Bank', 'IFSC']);
  });
});

describe('getPayoutAmount', () => {
  it('gives one rupee per whole point', () => {
    expect(getPayoutAmount(25)).toBe(25);
    expect(getPayoutAmount(12.9)).toBe(12);
  });

  it('never returns a negative amount', () => {
    expect(getPayoutAmount(0)).toBe(0);
    expect(getPayoutAmount(-4)).toBe(0);
    expect(getPayoutAmount(undefined)).toBe(0);
    expect(getPayoutAmount(NaN)).toBe(0);
  });

  it('formats amounts for the Indian locale', () => {
    expect(formatRupees(10)).toBe('₹10');
    expect(formatRupees(123456)).toBe('₹1,23,456');
  });
});

describe('validateWithdrawRequest', () => {
  it('rejects an empty or non-numeric amount', () => {
    expect(validateWithdrawRequest({ pointsAvailable: 50, pointsRequested: '' }).ok).toBe(false);
    expect(validateWithdrawRequest({ pointsAvailable: 50, pointsRequested: 'abc' }).ok).toBe(false);
    expect(validateWithdrawRequest({ pointsAvailable: 50, pointsRequested: -1 }).ok).toBe(false);
  });

  it('rejects fractional points', () => {
    expect(validateWithdrawRequest({ pointsAvailable: 50, pointsRequested: 12.5 }).ok).toBe(false);
  });

  it('holds an empty request', () => {
    const result = validateWithdrawRequest({ pointsAvailable: 50, pointsRequested: 0 });
    expect(result.ok).toBe(false);
    expect(result.message).toBeTruthy();
  });

  it('refuses to spend more than the balance', () => {
    const result = validateWithdrawRequest({ pointsAvailable: 20, pointsRequested: 21 });
    expect(result.ok).toBe(false);
    expect(result.message).toContain('20');
  });

  it('accepts a request inside the balance', () => {
    const result = validateWithdrawRequest({ pointsAvailable: 20, pointsRequested: 20 });
    expect(result).toEqual({ ok: true, message: null });
  });
});

describe('getUpiPayLink', () => {
  it('addresses the gateway from the saved destination', () => {
    expect(getUpiPayLink()).toBe('upi://pay?pa=8837067830%40ptyes');
  });

  it('prefills a whole-rupee amount', () => {
    expect(getUpiPayLink({ amount: 25 })).toBe('upi://pay?pa=8837067830%40ptyes&am=25');
    expect(getUpiPayLink({ amount: 25.9 })).toBe('upi://pay?pa=8837067830%40ptyes&am=25');
  });

  it('leaves the amount out when nothing is typed yet', () => {
    expect(getUpiPayLink({ amount: 0 })).toBe('upi://pay?pa=8837067830%40ptyes');
  });
});

describe('createWithdrawRequest', () => {
  it('stamps the reference, amount and destination on the request', () => {
    const now = new Date(2026, 11, 8, 10, 30, 0);
    const request = createWithdrawRequest({ pointsRequested: 25, now, random: 42, id: 'r1' });

    expect(request.reference).toBe('ZO-20261208-0042');
    expect(request.points).toBe(25);
    expect(request.amount).toBe(25);
    expect(request.status).toBe('Requested');
    expect(request.gateway).toBe('8837067830@ptyes');
    expect(request.bankAccountNumber).toBe('37910572062');
    expect(request.ifsc).toBe('SBIN0009446');
    expect(request.source).toBe('Zeroone');
  });

  it('floors a fractional request so no partial point is paid', () => {
    const request = createWithdrawRequest({ pointsRequested: 10.8, now: new Date(2026, 0, 2) });
    expect(request.points).toBe(10);
    expect(request.amount).toBe(10);
  });
});
