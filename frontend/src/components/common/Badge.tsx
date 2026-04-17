import { Badge as BSBadge } from 'react-bootstrap';
import type { BadgeProps } from 'react-bootstrap';

export function Badge({ ...props }: BadgeProps) {
  return <BSBadge {...props} />;
}
