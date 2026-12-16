'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuCalendarDays, LuX } from 'react-icons/lu';

import {
  Button,
  Flex,
  Icon,
  IconButton,
  Portal,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { DatePicker, type DateValue, Input, parseDate } from '@/components/ui/chakra-reservations';
import type { Locale } from '@/i18n/routing';

const calendarLocales: Record<Locale, string> = {
  sr: 'sr-Latn-RS',
  en: 'en-GB',
  hu: 'hu-HU',
  de: 'de-DE',
  ru: 'ru-RU',
};

export function ReservationDatePicker({
  id,
  label,
  locale,
}: {
  id: string;
  label: string;
  locale: Locale;
}) {
  const t = useTranslations('Reservations');
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<DateValue[]>([]);
  const calendarLocale = calendarLocales[locale];

  return (
    <DatePicker.Root
      locale={calendarLocale}
      timeZone="Europe/Belgrade"
      startOfWeek={1}
      required
      openOnClick
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      value={value}
      onValueChange={(details) => setValue(details.value)}
      ids={{ input: () => id }}
      positioning={{ placement: 'bottom-start', gutter: 10, strategy: 'fixed' }}
      translations={{
        content: t('chooseDate'),
        trigger: () => t('chooseDate'),
        prevTrigger: () => t('previousPeriod'),
        nextTrigger: () => t('nextPeriod'),
        viewTrigger: () => t('changeCalendarView'),
        clearTrigger: t('clear'),
        dayCell: (day) =>
          new Intl.DateTimeFormat(calendarLocale, { dateStyle: 'full', timeZone: 'UTC' }).format(
            day.value.toDate('UTC'),
          ),
      }}
      lazyMount
      unmountOnExit
      sx={style.calendar.root}
    >
      <Input type="hidden" required={false} name="date" value={value[0]?.toString() ?? ''} />
      <DatePicker.Control sx={style.calendar.control}>
        <DatePicker.Input
          aria-label={label}
          placeholder={t('datePlaceholder')}
          sx={style.calendar.input}
          onKeyDown={(event) => {
            if (
              event.key === 'ArrowDown' ||
              (event.key === 'Enter' && !event.currentTarget.value)
            ) {
              event.preventDefault();
              setOpen(true);
            }
          }}
        />
        <DatePicker.Trigger asChild>
          <IconButton
            type="button"
            sx={style.calendar.indicator}
            aria-label={t('chooseDate')}
            tabIndex={-1}
          >
            <Icon asChild sx={style.calendar.icon}>
              <LuCalendarDays />
            </Icon>
          </IconButton>
        </DatePicker.Trigger>
      </DatePicker.Control>
      <Portal>
        <DatePicker.Positioner sx={style.calendar.positioner}>
          <DatePicker.Content sx={style.calendar.content}>
            <Flex sx={style.calendar.topbar}>
              <Text sx={style.calendar.title}>{t('chooseDate')}</Text>
              <IconButton
                type="button"
                aria-label={t('closePicker')}
                onClick={() => setOpen(false)}
                sx={style.calendar.close}
              >
                <Icon asChild sx={style.calendar.icon}>
                  <LuX />
                </Icon>
              </IconButton>
            </Flex>
            <DatePicker.View view="day">
              <DatePicker.Header sx={style.calendar.navigation} />
              <DatePicker.DayTable sx={style.calendar.table} />
            </DatePicker.View>
            <DatePicker.View view="month">
              <DatePicker.Header sx={style.calendar.navigation} />
              <DatePicker.MonthTable columns={3} sx={style.calendar.table} />
            </DatePicker.View>
            <DatePicker.View view="year">
              <DatePicker.Header sx={style.calendar.navigation} />
              <DatePicker.YearTable columns={3} sx={style.calendar.table} />
            </DatePicker.View>
            <Flex sx={style.calendar.footer}>
              <DatePicker.ClearTrigger asChild>
                <Button type="button" sx={style.calendar.secondary}>
                  {t('clear')}
                </Button>
              </DatePicker.ClearTrigger>
              <Button
                type="button"
                sx={style.calendar.today}
                onClick={() => {
                  const date = new Intl.DateTimeFormat('sv-SE', {
                    timeZone: 'Europe/Belgrade',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                  }).format(new Date());
                  setValue([parseDate(date)]);
                  setOpen(false);
                }}
              >
                {t('today')}
              </Button>
            </Flex>
          </DatePicker.Content>
        </DatePicker.Positioner>
      </Portal>
    </DatePicker.Root>
  );
}

const style = {
  calendar: {
    root: { width: '100%' },
    control: { position: 'relative', width: '100%' },
    input: {
      layerStyle: 'reservationField',
      cursor: 'pointer',
      '&[data-state="open"]': { borderColor: 'shell.hover' },
    },
    indicator: {
      position: 'absolute',
      right: '0',
      top: '0',
      width: '40px',
      height: '40px',
      display: 'grid',
      placeItems: 'center',
      color: 'shell.hover',
      bg: 'transparent',
      border: '0',
      cursor: 'pointer',
    },
    icon: { width: '18px', height: '18px' },
    positioner: { zIndex: '1000', maxWidth: 'calc(100vw - 24px)' },
    content: {
      width: '320px',
      maxWidth: 'calc(100vw - 24px)',
      padding: '18px',
      border: '1px solid {colors.shell.gold}',
      borderRadius: '18px',
      background: 'neutral.subtle',
      color: 'shell.footer',
      boxShadow: '0 18px 60px var(--petrus-colors-shell-shadowStrong)',
      fontFamily: 'heading',
      _open: { animation: 'petrusEmblemAppear 0.18s ease' },
      '& [data-part="table-cell-trigger"]': {
        display: 'grid',
        placeItems: 'center',
        width: '100%',
        minHeight: '35px',
        padding: '4px',
        borderRadius: '9px',
        fontFamily: 'body',
        fontSize: '13px',
        fontWeight: '500',
        border: '0',
        background: 'transparent',
        cursor: 'pointer',
        _hover: { bg: 'accent.soft' },
        _focusVisible: { outlineColor: 'shell.gold', outlineOffset: '1px' },
        '&[data-today]': { boxShadow: 'inset 0 0 0 1px var(--petrus-colors-shell-gold)' },
        '&[data-selected]': {
          bg: 'shell.footer',
          color: 'shell.text',
          boxShadow: 'inset 0 0 0 1px var(--petrus-colors-shell-gold)',
          _hover: { bg: 'shell.footer', color: 'shell.text' },
        },
        '&[data-outside-range]': { opacity: '0.35' },
        '&[data-disabled]': { opacity: '0.25', cursor: 'not-allowed' },
      },
    },
    topbar: {
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: '10px',
      borderBottom: '1px solid {colors.neutral.border}',
      marginBottom: '12px',
    },
    title: { fontSize: '14px', lineHeight: '1.5', fontWeight: '700' },
    close: {
      width: '30px',
      height: '30px',
      display: 'grid',
      placeItems: 'center',
      borderRadius: '50%',
      color: 'shell.footer',
      bg: 'transparent',
      _hover: { bg: 'accent.soft' },
    },
    navigation: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '8px',
      '& button': {
        minHeight: '34px',
        padding: '6px',
        borderRadius: '8px',
        border: '0',
        bg: 'transparent',
        fontSize: '14px',
        cursor: 'pointer',
        _hover: { bg: 'accent.soft' },
      },
      '& svg': { width: '18px', height: '18px' },
    },
    table: {
      width: '100%',
      tableLayout: 'fixed',
      borderCollapse: 'separate',
      borderSpacing: '3px',
      '& th': {
        paddingBlock: '7px',
        color: 'neutral.muted',
        fontFamily: 'body',
        fontSize: '11px',
        fontWeight: '500',
      },
    },
    footer: {
      marginTop: '12px',
      paddingTop: '12px',
      borderTop: '1px solid {colors.neutral.border}',
      justifyContent: 'space-between',
    },
    secondary: {
      padding: '8px 12px',
      fontFamily: 'body',
      fontSize: '12px',
      borderRadius: '8px',
      _hover: { bg: 'accent.soft' },
    },
    today: {
      marginLeft: 'auto',
      padding: '8px 14px',
      fontFamily: 'body',
      fontSize: '12px',
      borderRadius: '8px',
      bg: 'shell.footer',
      color: 'shell.text',
      _hover: { bg: 'shell.footer', color: 'shell.hover' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
