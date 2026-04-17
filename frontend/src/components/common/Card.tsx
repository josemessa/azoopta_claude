import { Card as BSCard } from 'react-bootstrap';
import type { CardProps } from 'react-bootstrap';

export function Card({ ...props }: CardProps) {
  return <BSCard className="shadow-sm" {...props} />;
}
