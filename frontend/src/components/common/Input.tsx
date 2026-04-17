import { Form } from 'react-bootstrap';
import type { FormControlProps } from 'react-bootstrap';

export function Input({ ...props }: FormControlProps) {
  return <Form.Control {...props} />;
}
