import { expect, test } from '@playwright/test';

import {
  deliverReservation,
  getReservationEmailConfig,
  reservationEmail,
} from '../src/lib/reservations/email';
import { reservationSchema } from '../src/lib/reservations/validation';

const input = {
  locale: 'sr',
  fullName: 'Test Guest',
  date: '2026-12-25',
  time: '19:30',
  guests: '3',
  zone: 'non-smoking',
  phone: '+381 60 000 000',
  email: 'guest@example.com',
  notes: 'Test note',
  website: '',
};
const reservation = reservationSchema.parse(input);
const environment = { BREVO_API_KEY: 'test-key' };

test('routes stage, production and Vercel preview mail to the correct inbox', () => {
  expect(getReservationEmailConfig(environment)?.recipient).toBe('igorbezanovic@gmail.com');
  expect(
    getReservationEmailConfig({ ...environment, RESERVATIONS_ENV: 'production' })?.recipient,
  ).toBe('rezervacije@petruscaffe.com');
  for (const VERCEL_ENV of ['preview', 'development']) {
    expect(
      getReservationEmailConfig({ ...environment, RESERVATIONS_ENV: 'production', VERCEL_ENV })
        ?.recipient,
    ).toBe('igorbezanovic@gmail.com');
  }
  expect(
    getReservationEmailConfig({
      ...environment,
      RESERVATIONS_ENV: 'production',
      VERCEL_ENV: 'production',
    })?.recipient,
  ).toBe('rezervacije@petruscaffe.com');
  expect(
    getReservationEmailConfig({
      ...environment,
      RESERVATIONS_ENV: 'stage',
      VERCEL_ENV: 'production',
    })?.recipient,
  ).toBe('igorbezanovic@gmail.com');
  expect(getReservationEmailConfig({})).toBeNull();
  expect(getReservationEmailConfig({ ...environment, RESERVATIONS_ENV: 'typo' })).toBeNull();
});

test('email contains every field and replies go to the guest', () => {
  const config = getReservationEmailConfig(environment)!;
  const email = reservationEmail(reservation, config);
  expect(email.sender.email).toBe('rezervacije@petruscaffe.com');
  expect(email.to).toEqual([{ email: 'igorbezanovic@gmail.com' }]);
  expect(email.subject).toBe('Rezervacije "PETRUS"');
  expect(email.replyTo).toEqual({ name: input.fullName, email: input.email });
  for (const field of [
    'Test Guest',
    '2026-12-25',
    '19:30',
    'Broj osoba: 3',
    'Nepušačka zona',
    input.phone,
    input.email,
    'Test note',
    'Europe/Belgrade',
  ]) {
    expect(email.textContent).toContain(field);
  }
});

test('Brevo acknowledgement is required and failures never become success', async () => {
  const config = getReservationEmailConfig(environment)!;
  let sent = false;
  const fetcher: typeof fetch = async (url, options) => {
    sent = true;
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(options?.headers).toMatchObject({ 'api-key': 'test-key' });
    expect(JSON.parse(options?.body as string).replyTo.email).toBe(input.email);

    return Response.json({ messageId: '<test@brevo>' }, { status: 201 });
  };
  await deliverReservation(reservation, config, fetcher);
  expect(sent).toBe(true);
  for (const status of [200, 400, 401, 429, 500]) {
    await expect(
      deliverReservation(reservation, config, async () => Response.json({}, { status })),
    ).rejects.toThrow();
  }
  await expect(
    deliverReservation(reservation, config, async () => Response.json({}, { status: 201 })),
  ).rejects.toThrow();
  await expect(
    deliverReservation(reservation, config, async () => {
      throw new Error('Timeout');
    }),
  ).rejects.toThrow();
});

for (const invalid of [
  { date: '2026-02-30' },
  { date: 'bad' },
  { time: '25:30' },
  { time: '12:99' },
  { guests: '0' },
  { guests: '1.5' },
  { guests: -1 },
  { guests: '' },
  { fullName: 'Guest\r\nBcc: hidden@example.com' },
  { email: 'invalid' },
  { phone: 'words' },
  { zone: '' },
  { locale: 'zz' },
  { notes: 'x'.repeat(3001) },
  { website: 'spam.example' },
]) {
  test(`rejects invalid reservation ${Object.keys(invalid).join(',')}: ${JSON.stringify(invalid).slice(0, 45)}`, () => {
    expect(reservationSchema.safeParse({ ...input, ...invalid }).success).toBe(false);
  });
}

test('API rejects unsafe and invalid requests before contacting Brevo', async ({
  request,
  baseURL,
}) => {
  const external = await request.post('/api/reservations', {
    headers: { origin: 'https://untrusted.example' },
    data: input,
  });
  expect(external.status()).toBe(403);
  const invalid = await request.post('/api/reservations', {
    headers: { origin: baseURL! },
    data: { ...input, email: 'invalid' },
  });
  expect(invalid.status()).toBe(400);
  const oversize = await request.post('/api/reservations', {
    headers: { origin: baseURL! },
    data: { ...input, notes: 'x'.repeat(17000) },
  });
  expect(oversize.status()).toBe(413);
  const malformed = await request.post('/api/reservations', {
    headers: { origin: baseURL!, 'content-type': 'application/json' },
    data: '{',
  });
  expect(malformed.status()).toBe(400);
});
