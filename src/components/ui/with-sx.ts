import type { SystemStyleObject } from '@chakra-ui/react';
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type ComponentRef,
  createElement,
  type ElementType,
  forwardRef,
} from 'react';

type SxProps<Component extends ElementType> = Omit<ComponentPropsWithoutRef<Component>, 'css'> & {
  sx?: SystemStyleObject;
};

// Chakra v3 renamed sx to css. Keep the project API without forwarding sx to the DOM.
export function withSx<Component extends ElementType>(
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
