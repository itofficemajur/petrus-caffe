import 'server-only';

import { deliverReservation, getReservationEmailConfig } from './email';
import type { Reservation } from './validation';

export async function sendReservation(reservation: Reservation) {
  const config = getReservationEmailConfig(process.env);
  if (!config) {
    return 'configuration' as const;
  }
  await deliverReservation(reservation, config);

  return 'accepted' as const;
}
