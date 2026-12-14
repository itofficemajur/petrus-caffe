import { checkBotId } from 'botid/server';
import { NextRequest, NextResponse } from 'next/server';

import { sendReservation } from '@/lib/reservations/reservations.server';
import { reservationSchema } from '@/lib/reservations/validation';

export const runtime = 'nodejs';
const maximumBytes = 16 * 1024;

function reply(status: number, code: string) {
  return NextResponse.json({ code }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return reply(403, 'forbidden');
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return reply(415, 'invalid_content_type');
  }
  const reader = request.body?.getReader();
  if (!reader) {
    return reply(400, 'invalid_input');
  }
  let text = '';
  let bytes = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        break;
      }
      bytes += chunk.value.byteLength;
      if (bytes > maximumBytes) {
        await reader.cancel();

        return reply(413, 'payload_too_large');
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    const parsed = reservationSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      return reply(400, 'invalid_input');
    }
    try {
      const verification = await checkBotId({
        advancedOptions: { checkLevel: 'basic' },
      });
      if (verification.isBot) {
        return reply(403, 'forbidden');
      }
    } catch {
      console.error('Reservation bot verification failed');

      return reply(503, 'unavailable');
    }
    try {
      const result = await sendReservation(parsed.data);
      if (result === 'configuration') {
        return reply(503, 'unavailable');
      }

      return reply(200, 'accepted');
    } catch {
      // Do not log contact details, credentials or provider response bodies.
      console.error('Reservation email delivery failed');

      return reply(502, 'delivery_failed');
    }
  } catch {
    return reply(400, 'invalid_input');
  } finally {
    reader.releaseLock();
  }
}
