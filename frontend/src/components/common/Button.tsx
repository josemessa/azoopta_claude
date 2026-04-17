import { Button as BSButton } from 'react-bootstrap';
import type { ButtonProps } from 'react-bootstrap';

export function Button({ variant = 'primary', ...props }: ButtonProps) {
  return <BSButton variant={variant} {...props} />;
}
