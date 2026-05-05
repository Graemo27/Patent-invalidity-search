import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { API_BASE } from '../config';
import Button from './Button';
import './PasswordGate.css';

interface PasswordGateProps {
  checking?: boolean;
  onAuthenticated: (csrfToken: string) => void;
}

export default function PasswordGate({
  checking = false,
  onAuthenticated,
}: PasswordGateProps): React.ReactElement {
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordInputType = passwordVisible ? 'text' : 'password';
  const PasswordIcon = passwordVisible ? EyeOff : Eye;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password || submitting || checking) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (response.status === 429) {
        throw new Error('Too many attempts. Please try again later.');
      }
      if (!response.ok) {
        throw new Error('Incorrect password.');
      }

      const data = await response.json();
      if (!data?.csrf_token) {
        throw new Error('Could not start a secure session.');
      }

      onAuthenticated(data.csrf_token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="password-gate">
      <form className="password-gate__form" onSubmit={handleSubmit}>
        <h1 className="password-gate__title">Enter password for demo access</h1>
        <div className="password-gate__controls">
          <div className="password-gate__input-wrap">
            <input
              className="password-gate__input"
              type={passwordInputType}
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={checking || submitting}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'password-gate-error' : undefined}
            />
            <button
              type="button"
              className="password-gate__visibility-toggle"
              aria-label={passwordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={passwordVisible}
              disabled={checking || submitting}
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              <PasswordIcon size={16} aria-hidden="true" />
            </button>
          </div>
          <Button
            type="submit"
            className="password-gate__button"
            tone="contrast"
            variant="solid"
            size="medium"
            disabled={checking || submitting || !password}
          >
            {checking ? 'Checking access' : submitting ? 'Checking' : 'Continue'}
          </Button>
          {error && (
            <p className="password-gate__error" id="password-gate-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </form>
    </main>
  );
}
