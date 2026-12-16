'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { LuChevronDown, LuChevronUp } from 'react-icons/lu';

import {
  Box,
  Button,
  Grid,
  Icon,
  IconButton,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import {
  FieldLabel,
  FieldRoot,
  Input,
  NativeSelectField,
  NativeSelectIndicator,
  NativeSelectRoot,
  NumberInput,
  Option,
  Textarea,
} from '@/components/ui/chakra-reservations';
import { restaurant } from '@/config/site';
import content from '@/content/reservations.json';
import type { Locale } from '@/i18n/routing';
import { reservationSchema } from '@/lib/reservations/validation';

import { ReservationDatePicker } from './reservation-date-picker';
import { ReservationTimePicker } from './reservation-time-picker';

const fieldNames = [
  'fullName',
  'date',
  'time',
  'guests',
  'zone',
  'phone',
  'email',
  'notes',
] as const;

export function ReservationForm({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const t = useTranslations('Reservations');
  const [status, setStatus] = useState<'idle' | 'sending' | 'accepted' | 'invalid' | 'error'>(
    'idle',
  );
  const submitting = useRef(false);
  const lastAccepted = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLElement>) {
    event.preventDefault();
    if (submitting.current || !(event.currentTarget instanceof HTMLFormElement)) {
      return;
    }
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = reservationSchema.safeParse({ ...data, locale });
    if (!parsed.success) {
      setStatus('invalid');

      return;
    }
    const body = JSON.stringify(parsed.data);
    if (body === lastAccepted.current) {
      setStatus('accepted');

      return;
    }
    submitting.current = true;
    setStatus('sending');
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(20000),
      });
      const result: unknown = await response.json();
      if (
        response.ok &&
        typeof result === 'object' &&
        result !== null &&
        'code' in result &&
        result.code === 'accepted'
      ) {
        lastAccepted.current = body;
        setStatus('accepted');
      } else {
        setStatus(response.status === 400 ? 'invalid' : 'error');
      }
    } catch {
      setStatus('error');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Box as="form" aria-label={copy.heading} onSubmit={submit} aria-busy={status === 'sending'}>
      <Box aria-hidden="true" sx={style.form.honeypot}>
        <Input name="website" tabIndex={-1} autoComplete="off" aria-label="Website" />
      </Box>
      <Grid sx={style.form.grid}>
        {copy.fields.map((field, index) => {
          const name = fieldNames[index];
          const id = `reservation-${name}`;
          const fullWidth = name === 'fullName' || name === 'notes';

          return (
            <FieldRoot
              key={name}
              required={field.required}
              sx={fullWidth ? style.form.fullField : style.form.field}
            >
              <FieldLabel htmlFor={id} sx={style.form.label}>
                {field.label}
                {field.required && (
                  <Text as="span" sx={style.form.required} aria-hidden="true">
                    *
                  </Text>
                )}
              </FieldLabel>
              {field.type === 'select' ? (
                <NativeSelectRoot sx={style.form.selectRoot}>
                  <NativeSelectField
                    id={id}
                    name={name}
                    aria-required={field.required}
                    sx={style.form.select}
                  >
                    {field.options
                      .filter((option, position) => position === 0 || option !== '-')
                      .map((option, position) => (
                        <Option
                          key={position}
                          value={
                            position === 0
                              ? ''
                              : ['no-preference', 'smoking', 'non-smoking'][position - 1]
                          }
                        >
                          {option}
                        </Option>
                      ))}
                  </NativeSelectField>
                  <NativeSelectIndicator sx={style.form.selectIndicator} />
                </NativeSelectRoot>
              ) : field.type === 'date' ? (
                <ReservationDatePicker id={id} label={field.label} locale={locale} />
              ) : field.type === 'time' ? (
                <ReservationTimePicker id={id} label={field.label} />
              ) : field.type === 'number' ? (
                <NumberInput.Root
                  ids={{ input: id }}
                  name={name}
                  locale={locale}
                  min={1}
                  step={1}
                  smallStep={1}
                  pattern="[1-9][0-9]*"
                  inputMode="numeric"
                  allowOverflow={false}
                  allowMouseWheel={false}
                  required
                  translations={{
                    incrementLabel: t('increaseGuests'),
                    decrementLabel: t('decreaseGuests'),
                  }}
                  sx={style.form.guestsRoot}
                >
                  <NumberInput.Input aria-label={field.label} sx={style.form.input} />
                  <NumberInput.Control sx={style.form.guestsControl}>
                    <NumberInput.IncrementTrigger asChild>
                      <IconButton
                        type="button"
                        aria-label={t('increaseGuests')}
                        sx={style.form.guestStep}
                      >
                        <Icon asChild sx={style.form.guestIcon}>
                          <LuChevronUp />
                        </Icon>
                      </IconButton>
                    </NumberInput.IncrementTrigger>
                    <NumberInput.DecrementTrigger asChild>
                      <IconButton
                        type="button"
                        aria-label={t('decreaseGuests')}
                        sx={style.form.guestStep}
                      >
                        <Icon asChild sx={style.form.guestIcon}>
                          <LuChevronDown />
                        </Icon>
                      </IconButton>
                    </NumberInput.DecrementTrigger>
                  </NumberInput.Control>
                </NumberInput.Root>
              ) : field.type === 'textarea' ? (
                <Textarea
                  id={id}
                  name={name}
                  rows={4}
                  placeholder={field.placeholder}
                  sx={style.form.notes}
                />
              ) : (
                <Input
                  id={id}
                  name={name}
                  type={field.type}
                  required={field.required}
                  placeholder={field.placeholder || undefined}
                  autoComplete={
                    name === 'fullName'
                      ? 'name'
                      : name === 'phone'
                        ? 'tel'
                        : name === 'email'
                          ? 'email'
                          : 'off'
                  }
                  sx={style.form.input}
                />
              )}
            </FieldRoot>
          );
        })}
        <Button type="submit" disabled={status === 'sending'} sx={style.form.submit}>
          {status === 'sending' ? t('sending') : copy.submit}
        </Button>
      </Grid>
      {status !== 'idle' && status !== 'sending' && (
        <Text role={status === 'accepted' ? 'status' : 'alert'} sx={style.form.notice}>
          {t(status)}
          {status === 'error' && (
            <>
              {' '}
              <Link href={restaurant.phoneHref} sx={style.form.phone}>
                {restaurant.phone}
              </Link>
            </>
          )}
        </Text>
      )}
    </Box>
  );
}

const style = {
  form: {
    honeypot: { display: 'none' },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '20px',
      '@media (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    field: { display: 'block', minWidth: '0' },
    fullField: { display: 'block', gridColumn: '1 / -1', minWidth: '0' },
    label: {
      display: 'block',
      color: 'shell.text',
      fontFamily: 'heading',
      fontSize: '18px',
      fontWeight: '400',
      lineHeight: '18px',
      letterSpacing: '4px',
      textTransform: 'uppercase',
      paddingBottom: '10px',
      '@media (max-width: 640px)': { fontSize: '16px', lineHeight: '16px' },
    },
    required: { color: 'shell.required', marginLeft: '10px' },
    input: { layerStyle: 'reservationField' },
    notes: { layerStyle: 'reservationField', height: '79.1875px', resize: 'vertical' },
    selectRoot: { position: 'relative', width: '100%' },
    select: { layerStyle: 'reservationField', appearance: 'none' },
    selectIndicator: {
      position: 'absolute',
      right: '0',
      top: '0',
      display: 'grid',
      placeItems: 'center',
      color: 'shell.hover',
      pointerEvents: 'none',
      width: '40px',
      height: '40px',
      '& svg': { width: '18px', height: '18px' },
    },
    guestsRoot: { position: 'relative', width: '100%' },
    guestsControl: {
      position: 'absolute',
      right: '0',
      top: '0',
      display: 'flex',
      flexDirection: 'column',
      width: '40px',
      height: '40px',
    },
    guestStep: {
      display: 'grid',
      placeItems: 'center',
      width: '40px',
      height: '20px',
      padding: '0',
      border: '0',
      bg: 'transparent',
      color: 'shell.hover',
      cursor: 'pointer',
      _hover: { color: 'shell.text' },
      _disabled: { opacity: '0.35', cursor: 'not-allowed' },
    },
    guestIcon: { width: '18px', height: '18px' },
    submit: {
      gridColumn: '1 / -1',
      width: '100%',
      height: '40px',
      padding: '0 16px',
      bg: 'shell.text',
      color: 'shell.footer',
      border: '1px solid {colors.shell.footer}',
      borderRadius: '2px',
      fontFamily: 'heading',
      fontSize: '20px',
      fontWeight: '400',
      lineHeight: '20px',
      letterSpacing: '5px',
      _hover: { bg: 'shell.gold' },
      '@media (max-width: 640px)': { fontSize: '16px' },
    },
    notice: { marginTop: '20px', fontSize: '14px', lineHeight: '1.5' },
    phone: { color: 'shell.hover', textDecoration: 'underline' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
