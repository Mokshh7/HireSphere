import { useNavigate } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Page not found"
      description="The route you requested does not exist or has been moved."
      actionLabel="Back to Opportunity Board"
      onAction={() => navigate('/')}
    />
  );
}
