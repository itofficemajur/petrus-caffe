'use client';

import {
  chakra,
  DatePicker as ChakraDatePicker,
  Field as ChakraField,
  Input as ChakraInput,
  NativeSelect as ChakraNativeSelect,
  NumberInput as ChakraNumberInput,
  Popover as ChakraPopover,
  RadioGroup as ChakraRadioGroup,
  Textarea as ChakraTextarea,
} from '@chakra-ui/react';

import { withSx } from './with-sx';

export type { DateValue } from '@chakra-ui/react';
export { parseDate } from '@chakra-ui/react';

export const Option = withSx(chakra.option);
export const FieldLabel = withSx(ChakraField.Label, { unstyled: true });
export const FieldRoot = withSx(ChakraField.Root, { unstyled: true });
export const Input = withSx(ChakraInput, { unstyled: true });
export const Textarea = withSx(ChakraTextarea, { unstyled: true });
export const NativeSelectRoot = withSx(ChakraNativeSelect.Root, { unstyled: true });
export const NativeSelectField = withSx(ChakraNativeSelect.Field, { unstyled: true });
export const NativeSelectIndicator = withSx(ChakraNativeSelect.Indicator, { unstyled: true });

export const DatePicker = {
  Root: withSx(ChakraDatePicker.Root, { unstyled: true }),
  Control: withSx(ChakraDatePicker.Control, { unstyled: true }),
  Input: withSx(ChakraDatePicker.Input, { unstyled: true }),
  Trigger: withSx(ChakraDatePicker.Trigger, { unstyled: true }),
  Positioner: withSx(ChakraDatePicker.Positioner, { unstyled: true }),
  Content: withSx(ChakraDatePicker.Content, { unstyled: true }),
  View: withSx(ChakraDatePicker.View, { unstyled: true }),
  Header: withSx(ChakraDatePicker.Header, { unstyled: true }),
  DayTable: withSx(ChakraDatePicker.DayTable, { unstyled: true }),
  MonthTable: withSx(ChakraDatePicker.MonthTable, { unstyled: true }),
  YearTable: withSx(ChakraDatePicker.YearTable, { unstyled: true }),
  PresetTrigger: withSx(ChakraDatePicker.PresetTrigger, { unstyled: true }),
  ClearTrigger: withSx(ChakraDatePicker.ClearTrigger, { unstyled: true }),
};

export const Popover = {
  Root: ChakraPopover.Root,
  Anchor: withSx(ChakraPopover.Anchor),
  Trigger: withSx(ChakraPopover.Trigger),
  Positioner: withSx(ChakraPopover.Positioner),
  Content: withSx(ChakraPopover.Content, { unstyled: true }),
  Title: withSx(ChakraPopover.Title, { unstyled: true }),
  CloseTrigger: withSx(ChakraPopover.CloseTrigger),
};

export const RadioGroup = {
  Root: withSx(ChakraRadioGroup.Root, { unstyled: true }),
  Label: withSx(ChakraRadioGroup.Label, { unstyled: true }),
  Item: withSx(ChakraRadioGroup.Item, { unstyled: true }),
  ItemText: withSx(ChakraRadioGroup.ItemText, { unstyled: true }),
  ItemHiddenInput: ChakraRadioGroup.ItemHiddenInput,
};

export const NumberInput = {
  Root: withSx(ChakraNumberInput.Root, { unstyled: true }),
  Input: withSx(ChakraNumberInput.Input, { unstyled: true }),
  Control: withSx(ChakraNumberInput.Control, { unstyled: true }),
  IncrementTrigger: withSx(ChakraNumberInput.IncrementTrigger, { unstyled: true }),
  DecrementTrigger: withSx(ChakraNumberInput.DecrementTrigger, { unstyled: true }),
};
