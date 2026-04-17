import { Form } from 'react-bootstrap';
import type { FormControlProps } from 'react-bootstrap';

export function TextArea({ as = 'textarea', ...props }: FormControlProps) {
  return <Form.Control as={as} {...props} />;
}
