import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { Lock, Mail } from 'lucide-react';
import { useMeta } from '../../hooks/useMeta';
import Notice from '../../components/ui/Notice';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const meta = useMeta();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      const user = useAuthStore.getState().user;
      const home = user?.role === 'admin' ? '/admin' : '/';
      // Go back where the visitor was heading, unless their role cannot open it
      const allowed = from !== '/' && (user?.role === 'admin' || !from.startsWith('/admin'));
      navigate(allowed ? from : home, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (role: 'admin' | 'customer') => {
    if (role === 'admin') {
      setEmail('admin@shopmind.ai');
      setPassword('admin123');
    } else {
      setEmail('customer1@test.com');
      setPassword('password123');
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-text-primary">
          Sign In
        </h2>
        <p className="text-xs text-text-secondary mt-1">
          Access your buyer account or admin operations console
        </p>
      </div>

      {error && <Notice kind="error">{error}</Notice>}

      {/* Quick Demo Fill Buttons: only while the seeded demo passwords are in use */}
      {meta?.demo_logins && (
      <div className="bg-background/80 p-3 rounded-lg border border-border">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary block mb-2">
          Public demo accounts
        </span>
        <p className="text-[11px] text-text-secondary mb-2">These passwords are published in the project README. Do not reuse them anywhere.</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleDemoFill('admin')}
            className="flex-1 py-1 px-2 text-xs font-medium rounded border border-navy/20 bg-white text-navy hover:bg-navy/5 transition-colors"
          >
            Admin User
          </button>
          <button
            type="button"
            onClick={() => handleDemoFill('customer')}
            className="flex-1 py-1 px-2 text-xs font-medium rounded border border-border bg-white text-text-primary hover:bg-background transition-colors"
          >
            Customer User
          </button>
        </div>
      </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="w-4 h-4" />}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="w-4 h-4" />}
        />

        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Sign In
        </Button>
      </form>

      <div className="text-center text-xs text-text-secondary">
        Don't have an account yet?{' '}
        <Link to="/register" className="font-semibold text-navy hover:underline">
          Create an account
        </Link>
      </div>
    </div>
  );
};

export default LoginPage;
