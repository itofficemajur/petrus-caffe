'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LuClock3, LuX } from 'react-icons/lu';

import {
  Button,
  Flex,
  Grid,
  Icon,
  IconButton,
  Portal,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { Input, Popover, RadioGroup } from '@/components/ui/chakra-reservations';

const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function ReservationTimePicker({ id, label }: { id: string; label: string }) {
  const t = useTranslations('Reservations');
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  function changeOpen(next: boolean) {
    if (next && !open) {
      const parts = timePattern.test(value) ? value.split(':') : [];
      setHour(parts[0] ?? '');
      setMinute(parts[1] ?? '');
    }
    setOpen(next);
  }

  useEffect(() => {
    if (!open) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      for (const column of contentRef.current?.querySelectorAll<HTMLElement>(
        '[data-part="root"][data-scope="radio-group"]',
      ) ?? []) {
        const checked = column.querySelector<HTMLElement>(
          '[data-part="item"][data-state="checked"]',
        );
        if (checked) {
          column.scrollTop = checked.offsetTop - (column.clientHeight - checked.clientHeight) / 2;
        }
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <Popover.Root
      open={open}
      ids={{ content: `${id}-picker` }}
      onOpenChange={(details) => changeOpen(details.open)}
      positioning={{ placement: 'bottom-start', gutter: 10, strategy: 'fixed' }}
      initialFocusEl={() =>
        contentRef.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked') ??
        contentRef.current?.querySelector<HTMLInputElement>('input[type="radio"]') ??
        null
      }
      finalFocusEl={() => inputRef.current}
      lazyMount
      unmountOnExit
    >
      <Popover.Anchor sx={style.time.control}>
        <Input
          ref={inputRef}
          id={id}
          name="time"
          type="text"
          required
          autoComplete="off"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${id}-picker`}
          placeholder={t('timePlaceholder')}
          value={value}
          onClick={() => changeOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'Enter') {
              event.preventDefault();
              changeOpen(true);
            }
          }}
          onChange={(event) => {
            const text = event.currentTarget.value;
            setValue(text);
            event.currentTarget.setCustomValidity(
              text && !timePattern.test(text) ? t('invalidTime') : '',
            );
          }}
          sx={style.time.input}
        />
        <Popover.Trigger asChild>
          <IconButton
            type="button"
            tabIndex={-1}
            aria-label={t('chooseTime')}
            sx={style.time.indicator}
          >
            <Icon asChild sx={style.time.icon}>
              <LuClock3 />
            </Icon>
          </IconButton>
        </Popover.Trigger>
      </Popover.Anchor>
      <Portal>
        <Popover.Positioner sx={style.time.positioner}>
          <Popover.Content ref={contentRef} sx={style.time.content}>
            <Flex sx={style.time.topbar}>
              <Popover.Title sx={style.time.title}>{t('chooseTime')}</Popover.Title>
              <Popover.CloseTrigger asChild>
                <IconButton type="button" aria-label={t('closePicker')} sx={style.time.close}>
                  <Icon asChild sx={style.time.icon}>
                    <LuX />
                  </Icon>
                </IconButton>
              </Popover.CloseTrigger>
            </Flex>
            <Flex sx={style.time.preview} aria-live="polite">
              <Text as="span" sx={style.time.digits}>
                {hour || '––'}
              </Text>
              <Text as="span" sx={style.time.colon}>
                :
              </Text>
              <Text as="span" sx={style.time.digits}>
                {minute || '––'}
              </Text>
            </Flex>
            <Grid sx={style.time.columns}>
              <Flex sx={style.time.column}>
                <Text id={`${id}-hours-label`} sx={style.time.caption}>
                  {t('hours')}
                </Text>
                <RadioGroup.Root
                  aria-labelledby={`${id}-hours-label`}
                  value={hour}
                  onValueChange={(details) => setHour(details.value ?? '')}
                  sx={style.time.options}
                >
                  {hours.map((option) => (
                    <RadioGroup.Item key={option} value={option} sx={style.time.option}>
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemText>{option}</RadioGroup.ItemText>
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
              </Flex>
              <Flex sx={style.time.column}>
                <Text id={`${id}-minutes-label`} sx={style.time.caption}>
                  {t('minutes')}
                </Text>
                <RadioGroup.Root
                  aria-labelledby={`${id}-minutes-label`}
                  value={minute}
                  onValueChange={(details) => setMinute(details.value ?? '')}
                  sx={style.time.options}
                >
                  {minutes.map((option) => (
                    <RadioGroup.Item key={option} value={option} sx={style.time.option}>
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemText>{option}</RadioGroup.ItemText>
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
              </Flex>
            </Grid>
            <Flex sx={style.time.footer}>
              <Button type="button" sx={style.time.secondary} onClick={() => changeOpen(false)}>
                {t('cancel')}
              </Button>
              <Button
                type="button"
                disabled={!hour || !minute}
                sx={style.time.confirm}
                onClick={() => {
                  setValue(`${hour}:${minute}`);
                  inputRef.current?.setCustomValidity('');
                  setOpen(false);
                }}
              >
                {t('applyTime')}
              </Button>
            </Flex>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

const style = {
  time: {
    control: { position: 'relative', width: '100%' },
    input: {
      layerStyle: 'reservationField',
      cursor: 'pointer',
      '&[aria-expanded="true"]': { borderColor: 'shell.hover' },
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
      width: '300px',
      maxWidth: 'calc(100vw - 24px)',
      padding: '18px',
      border: '1px solid {colors.shell.gold}',
      borderRadius: '18px',
      bg: 'neutral.subtle',
      color: 'shell.footer',
      boxShadow: '0 18px 60px var(--petrus-colors-shell-shadowStrong)',
      fontFamily: 'heading',
      _open: { animation: 'petrusEmblemAppear 0.18s ease' },
    },
    topbar: { alignItems: 'center', justifyContent: 'space-between' },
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
    preview: {
      justifyContent: 'center',
      alignItems: 'center',
      gap: '10px',
      paddingBlock: '14px',
      marginBottom: '12px',
      borderBottom: '1px solid {colors.neutral.border}',
    },
    digits: {
      fontSize: '32px',
      lineHeight: '1.3',
      fontVariantNumeric: 'tabular-nums',
      minWidth: '52px',
      textAlign: 'center',
    },
    colon: { fontSize: '24px', lineHeight: '1', color: 'shell.gold' },
    columns: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '14px' },
    column: { flexDirection: 'column', gap: '8px', minWidth: '0' },
    caption: {
      textAlign: 'center',
      fontFamily: 'body',
      fontSize: '11px',
      textTransform: 'uppercase',
      letterSpacing: '1px',
      color: 'neutral.muted',
    },
    options: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      height: '190px',
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      padding: '4px',
      scrollbarWidth: 'thin',
      scrollbarColor: 'var(--petrus-colors-shell-gold) transparent',
    },
    option: {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      minHeight: '36px',
      borderRadius: '9px',
      fontFamily: 'body',
      fontSize: '16px',
      fontVariantNumeric: 'tabular-nums',
      cursor: 'pointer',
      _hover: { bg: 'accent.soft' },
      '&[data-state="checked"]': {
        bg: 'shell.footer',
        color: 'shell.text',
        boxShadow: 'inset 0 0 0 1px var(--petrus-colors-shell-gold)',
        _hover: { bg: 'shell.footer', color: 'shell.text' },
      },
      _focusWithin: { outline: '2px solid {colors.shell.gold}', outlineOffset: '1px' },
    },
    footer: {
      marginTop: '16px',
      paddingTop: '12px',
      borderTop: '1px solid {colors.neutral.border}',
      gap: '12px',
      justifyContent: 'space-between',
    },
    secondary: {
      padding: '9px 12px',
      fontFamily: 'body',
      fontSize: '12px',
      borderRadius: '8px',
      _hover: { bg: 'accent.soft' },
    },
    confirm: {
      padding: '9px 14px',
      fontFamily: 'body',
      fontSize: '12px',
      borderRadius: '8px',
      bg: 'shell.footer',
      color: 'shell.text',
      _hover: { bg: 'shell.footer', color: 'shell.hover' },
      _disabled: { opacity: '0.4', cursor: 'not-allowed' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
