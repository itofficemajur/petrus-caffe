'use client';

import { Dialog as ChakraDialog } from '@chakra-ui/react';

import { withSx } from './with-sx';

export const Dialog = {
  Root: ChakraDialog.Root,
  Backdrop: withSx(ChakraDialog.Backdrop),
  Positioner: withSx(ChakraDialog.Positioner),
  Content: withSx(ChakraDialog.Content),
  Title: withSx(ChakraDialog.Title),
  CloseTrigger: withSx(ChakraDialog.CloseTrigger),
};
