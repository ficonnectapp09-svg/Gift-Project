import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/common/FeedbackStates';

export function ProtectedRoute() {
  const { user, organizer, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Verifying organizer session..." />
      </div>
    );
  }

  if (!user || !organizer) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
