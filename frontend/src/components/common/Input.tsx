import { Form } from 'react-bootstrap';

interface InputProps extends Omit<React.ComponentProps<typeof Form.Control>, 'as'> {
  type?: string;
}

export function Input(props: InputProps) {
  return <Form.Control {...props} />;
}