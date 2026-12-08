'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuChevronDown, LuChevronUp } from 'react-icons/lu';

import {
  Box,
  Button,
  FieldLabel,
  FieldRoot,
  Grid,
  Icon,
  IconButton,
  Input,
  Link,
  NativeSelectField,
  NativeSelectIndicator,
  NativeSelectRoot,
  NumberInput,
  Option,
  type SystemStyleObject,
  Text,
  Textarea,
} from '@/components/ui/chakra';
import { restaurant } from '@/config/site';
import content from '@/content/reservations.json';
import type { Locale } from '@/i18n/routing';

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
  const [showNotice, setShowNotice] = useState(false);

  return (
    <Box
      as="form"
      aria-label={copy.heading}
      onSubmit={(event) => {
        event.preventDefault();
        setShowNotice(true);
      }}
    >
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
                    aria-required="true"
                    sx={style.form.select}
                  >
                    {field.options
                      .filter((option, position) => position === 0 || option !== '-')
                      .map((option, position) => (
                        <Option key={position} value={position === 0 ? '' : option}>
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
        <Button type="submit" sx={style.form.submit}>
          {copy.submit}
        </Button>
      </Grid>
      {showNotice && (
        <Text role="status" sx={style.form.notice}>
          {t('notConnected')}{' '}
          <Link href={restaurant.phoneHref} sx={style.form.phone}>
            {restaurant.phone}
          </Link>
        </Text>
      )}
    </Box>
  );
}

const style = {
  form: {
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
