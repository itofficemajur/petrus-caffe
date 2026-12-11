import { z } from 'zod';

import { restaurant } from '@/config/site';

import type { Reservation } from './validation';

const emailConfigSchema = z.object({
  BREVO_API_KEY: z.string().trim().min(1),
  RESERVATIONS_ENV: z.enum(['stage', 'production']).default('stage'),
  VERCEL_ENV: z.string().optional(),
});

export function getReservationEmailConfig(environment: Record<string, string | undefined>) {
  const parsed = emailConfigSchema.safeParse(environment);
  if (!parsed.success) {
    return null;
  }
  const env = parsed.data;
  // Preview/development deployments must never notify the production inbox.
  const production =
    env.RESERVATIONS_ENV === 'production' && (!env.VERCEL_ENV || env.VERCEL_ENV === 'production');

  return {
    apiKey: env.BREVO_API_KEY,
    sender: restaurant.reservations.sender,
    recipient: production ? restaurant.reservations.production : restaurant.reservations.stage,
    stage: !production,
  };
}

type EmailConfig = NonNullable<ReturnType<typeof getReservationEmailConfig>>;

export function reservationEmail(reservation: Reservation, config: EmailConfig) {
  const zone = {
    'no-preference': 'Nije važno',
    smoking: 'Pušačka zona',
    'non-smoking': 'Nepušačka zona',
  }[reservation.zone];

  return {
    sender: { name: restaurant.name, email: config.sender },
    to: [{ email: config.recipient }],
    replyTo: { email: reservation.email, name: reservation.fullName },
    subject: 'Rezervacije "PETRUS"',
    textContent: [
      'Novi zahtev za rezervaciju — nije automatski potvrđena rezervacija.',
      '',
      `Ime i prezime: ${reservation.fullName}`,
      `Datum: ${reservation.date}`,
      `Vreme: ${reservation.time} (${siteTimeZone})`,
      `Broj osoba: ${reservation.guests}`,
      `Zona: ${zone}`,
      `Telefon: ${reservation.phone}`,
      `E-mail: ${reservation.email}`,
      `Jezik forme: ${reservation.locale}`,
      '',
      `Napomena: ${reservation.notes || '—'}`,
    ].join('\n'),
  };
}

const siteTimeZone = 'Europe/Belgrade';

export async function deliverReservation(
  reservation: Reservation,
  config: EmailConfig,
  fetcher: typeof fetch = fetch,
) {
  const response = await fetcher('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(reservationEmail(reservation, config)),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 201) {
    throw new Error('Reservation email provider rejected the request');
  }
  const data: unknown = await response.json();
  if (!z.object({ messageId: z.string().min(1) }).safeParse(data).success) {
    throw new Error('Reservation email provider returned an invalid acknowledgement');
  }
}
