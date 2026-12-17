import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { readingsApi } from '../services/api';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function DashboardProbe() {
  const { user } = useAuth();
  return (
    <div>
      <p>Dashboard for {user?.name}</p>
      <button
        type="button"
        onClick={() => {
          void readingsApi
            .create({ date: '2026-10-15', slot: 'MORNING_FASTING', value: 112 })
            .catch(() => {});
        }}
      >
        Trigger Protected Request
      </button>
    </div>
  );
}

function renderAuthApp(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardProbe />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('AuthProvider session cookie verification and 401 handling', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('does not authenticate or open the dashboard when registration succeeds but the session cookie is not stored', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/session')) {
        return jsonResponse(200, { authenticated: false, user: null });
      }
      if (url.endsWith('/api/auth/register')) {
        return jsonResponse(201, {
          user: {
            id: 'user-1',
            name: 'Aarav Sharma',
            email: 'aarav@example.com',
            createdAt: '2026-10-15T08:00:00.000Z',
          },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    renderAuthApp(['/register']);

    await user.type(await screen.findByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass@123');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass@123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/your browser did not store the session cookie/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/dashboard for/i)).not.toBeInTheDocument();
  });

  it('opens the dashboard only after GET /api/auth/session confirms the cookie-backed session', async () => {
    const user = userEvent.setup();
    let cookieStored = false;
    const mockUser = {
      id: 'user-2',
      name: 'Meera Nair',
      email: 'meera@example.com',
      createdAt: '2026-10-15T08:00:00.000Z',
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/session')) {
        return jsonResponse(200, {
          authenticated: cookieStored,
          user: cookieStored ? mockUser : null,
        });
      }
      if (url.endsWith('/api/auth/register')) {
        cookieStored = true;
        return jsonResponse(201, { user: mockUser });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    renderAuthApp(['/register']);

    await user.type(await screen.findByLabelText(/full name/i), 'Meera Nair');
    await user.type(screen.getByLabelText(/email address/i), 'meera@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass@123');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass@123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Dashboard for Meera Nair')).toBeInTheDocument();
  });

  it('clears user state, redirects to /login, and displays the session message on 401 from protected endpoints', async () => {
    const user = userEvent.setup();
    const mockUser = {
      id: 'user-3',
      name: 'Kabir Verma',
      email: 'kabir@example.com',
      createdAt: '2026-10-15T08:00:00.000Z',
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/session')) {
        return jsonResponse(200, { authenticated: true, user: mockUser });
      }
      if (url.endsWith('/api/readings')) {
        return jsonResponse(401, {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Please sign in to continue.',
          },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    renderAuthApp(['/']);

    expect(await screen.findByText('Dashboard for Kabir Verma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /trigger protected request/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to sweety/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Please sign in to continue.');
  });
});
