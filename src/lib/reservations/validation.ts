import { z } from 'zod';

import { routing } from '@/i18n/routing';

const singleLine = (maximum: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maximum)
    .refine((value) => !/[\r\n\u0000]/.test(value));

export const reservationSchema = z.object({
  locale: z.enum(routing.locales),
  fullName: singleLine(200),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T12:00:00Z`);

      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  guests: z
    .union([z.string().regex(/^[1-9]\d*$/), z.number()])
    .pipe(z.coerce.number<string | number>().int().positive()),
  zone: z.enum(['no-preference', 'smoking', 'non-smoking']),
  phone: singleLine(50).refine((value) => /^[+\d\s()./-]+$/.test(value) && /\d/.test(value)),
  email: z.email().max(254),
  notes: z.string().trim().max(3000).default(''),
  website: z.literal('').optional(),
});

export type Reservation = z.infer<typeof reservationSchema>;
