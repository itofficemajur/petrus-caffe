'use client';

import {
  Box as ChakraBox,
  Button as ChakraButton,
  chakra,
  CloseButton as ChakraCloseButton,
  Drawer as ChakraDrawer,
  Flex as ChakraFlex,
  Grid as ChakraGrid,
  Heading as ChakraHeading,
  Icon as ChakraIcon,
  IconButton as ChakraIconButton,
  Link as ChakraLink,
  List as ChakraList,
  Separator as ChakraSeparator,
  Text as ChakraText,
  VisuallyHidden as ChakraVisuallyHidden,
} from '@chakra-ui/react';

import { withSx } from './with-sx';

export type { SystemStyleObject } from '@chakra-ui/react';
export { Portal } from '@chakra-ui/react';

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
