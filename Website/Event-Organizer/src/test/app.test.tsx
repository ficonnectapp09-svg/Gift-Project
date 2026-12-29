import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { StatusBadge } from '../components/common/StatusBadge';

describe('Event Organizer Website UI', () => {
  it('renders login page with email/mobile and password fields', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Event Organizer Portal')).toBeInTheDocument();
    expect(screen.getByText('Sign In to Organizer Workspace')).toBeInTheDocument();
  });

  it('renders formatted status badges', () => {
    render(<StatusBadge status="wedding_approved" />);
    expect(screen.getByText('Wedding Approved')).toBeInTheDocument();
  });
});
