'use client';

import type { SystemStyleObject } from '@chakra-ui/react';
import {
  Box as ChakraBox,
  Button as ChakraButton,
  chakra,
  CloseButton as ChakraCloseButton,
  DatePicker as ChakraDatePicker,
  Dialog as ChakraDialog,
  Drawer as ChakraDrawer,
  Field as ChakraField,
  Flex as ChakraFlex,
  Grid as ChakraGrid,
  Heading as ChakraHeading,
  Icon as ChakraIcon,
  IconButton as ChakraIconButton,
  Input as ChakraInput,
  Link as ChakraLink,
  List as ChakraList,
  NativeSelect as ChakraNativeSelect,
  NumberInput as ChakraNumberInput,
  Popover as ChakraPopover,
  RadioGroup as ChakraRadioGroup,
  Separator as ChakraSeparator,
  Text as ChakraText,
  Textarea as ChakraTextarea,
  VisuallyHidden as ChakraVisuallyHidden,
} from '@chakra-ui/react';
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type ComponentRef,
  createElement,
  type ElementType,
  forwardRef,
} from 'react';

export type { SystemStyleObject } from '@chakra-ui/react';
export type { DateValue } from '@chakra-ui/react';
export { parseDate, Portal } from '@chakra-ui/react';

type SxProps<Component extends ElementType> = Omit<ComponentPropsWithoutRef<Component>, 'css'> & {
  sx?: SystemStyleObject;
};

// Chakra v3 renamed sx to css. Keep the project API without forwarding sx to the DOM.
function withSx<Component extends ElementType>(
  component: Component,
  defaults?: Partial<ComponentPropsWithoutRef<Component>>,
) {
  const SxComponent = forwardRef<ComponentRef<Component>, SxProps<Component>>(
    function SxComponent(input, ref) {
      const { sx, ...props } = input as SxProps<Component>;

      return createElement(component, {
        ...defaults,
        ...props,
        ref,
        css: sx,
      } as ComponentPropsWithRef<Component>);
    },
  );

  return SxComponent;
}

export const Option = withSx(chakra.option);
export const FieldLabel = withSx(ChakraField.Label, { unstyled: true });
export const FieldRoot = withSx(ChakraField.Root, { unstyled: true });
export const Input = withSx(ChakraInput, { unstyled: true });
export const Textarea = withSx(ChakraTextarea, { unstyled: true });
export const NativeSelectRoot = withSx(ChakraNativeSelect.Root, { unstyled: true });
export const NativeSelectField = withSx(ChakraNativeSelect.Field, { unstyled: true });
export const NativeSelectIndicator = withSx(ChakraNativeSelect.Indicator, { unstyled: true });

export const Frame = withSx(chakra.iframe);
export const Box = withSx(ChakraBox);
export const Flex = withSx(ChakraFlex);
export const Grid = withSx(ChakraGrid);
export const Text = withSx(ChakraText);
export const Heading = withSx(ChakraHeading, { unstyled: true });
export const Link = withSx(ChakraLink, { unstyled: true });
export const Button = withSx(ChakraButton, { unstyled: true });
export const IconButton = withSx(ChakraIconButton, { unstyled: true });
export const CloseButton = withSx(ChakraCloseButton, { unstyled: true });
export const Icon = withSx(ChakraIcon);
export const Separator = withSx(ChakraSeparator);
export const VisuallyHidden = withSx(ChakraVisuallyHidden);
export const ListRoot = withSx(ChakraList.Root);
export const ListItem = withSx(ChakraList.Item);
export const Drawer = {
  Root: ChakraDrawer.Root,
  Trigger: withSx(ChakraDrawer.Trigger),
  Backdrop: withSx(ChakraDrawer.Backdrop),
  Positioner: withSx(ChakraDrawer.Positioner),
  Content: withSx(ChakraDrawer.Content),
  Header: withSx(ChakraDrawer.Header),
  Title: withSx(ChakraDrawer.Title),
  CloseTrigger: withSx(ChakraDrawer.CloseTrigger),
  Body: withSx(ChakraDrawer.Body),
  Footer: withSx(ChakraDrawer.Footer),
};

export const Dialog = {
  Root: ChakraDialog.Root,
  Backdrop: withSx(ChakraDialog.Backdrop),
  Positioner: withSx(ChakraDialog.Positioner),
  Content: withSx(ChakraDialog.Content),
  Title: withSx(ChakraDialog.Title),
  CloseTrigger: withSx(ChakraDialog.CloseTrigger),
};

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
