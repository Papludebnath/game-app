import { useCallback, useState } from 'react';
import { createWithdrawRequest, validateWithdrawRequest } from './payoutWallet';

/**
 * Withdraw requests for the wallet screen. A request is recorded with its
 * reference and destination, while the collected point balance itself stays in
 * the shared provider: requesting a transfer never destroys collected points.
 */
export function usePayoutWallet({ available }) {
  const [requests, setRequests] = useState([]);
  const [requestedPoints, setRequestedPoints] = useState(0);

  const withdrawablePoints = Math.max(0, available - requestedPoints);

  const submitRequest = useCallback(
    (pointsRequested) => {
      const check = validateWithdrawRequest({
        pointsAvailable: withdrawablePoints,
        pointsRequested,
      });
      if (!check.ok) {
        return check;
      }
      const request = createWithdrawRequest({ pointsRequested });
      setRequests((previous) => [request, ...previous]);
      setRequestedPoints((previous) => previous + request.points);
      return { ok: true, message: null, request };
    },
    [withdrawablePoints],
  );

  return {
    requests,
    requestedPoints,
    withdrawablePoints,
    submitRequest,
  };
}
