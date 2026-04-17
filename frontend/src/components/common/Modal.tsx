import { Modal as BSModal } from 'react-bootstrap';
import type { ModalProps } from 'react-bootstrap';

export function Modal({ ...props }: ModalProps) {
  return <BSModal {...props} />;
}
