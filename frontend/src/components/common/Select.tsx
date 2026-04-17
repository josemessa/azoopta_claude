import { Form } from 'react-bootstrap';
import type { FormSelectProps } from 'react-bootstrap';

export function Select({ ...props }: FormSelectProps) {
  return <Form.Select {...props} />;
}
