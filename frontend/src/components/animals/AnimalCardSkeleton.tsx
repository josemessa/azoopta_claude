import { Card, Placeholder } from 'react-bootstrap';

export function AnimalCardSkeleton() {
  return (
    <Card>
      <Placeholder animation="wave" style={{ height: '200px' }} />
      <Card.Body>
        <Placeholder as={Card.Title} animation="wave" xs={6} />
        <Placeholder as={Card.Text} animation="wave" xs={4} />
        <div className="d-flex gap-2">
          <Placeholder bg="secondary" xs={3} style={{ height: '24px' }} />
          <Placeholder bg="secondary" xs={3} style={{ height: '24px' }} />
        </div>
      </Card.Body>
    </Card>
  );
}
