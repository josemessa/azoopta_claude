import { Badge as BSBadge } from 'react-bootstrap';

interface BadgeProps extends Omit<React.ComponentProps<typeof BSBadge>, 'as'> {
  bg?: string;
  text?: string;
  pill?: boolean;
}

export function Badge(props: BadgeProps) {
  return <BSBadge {...props} />;
}