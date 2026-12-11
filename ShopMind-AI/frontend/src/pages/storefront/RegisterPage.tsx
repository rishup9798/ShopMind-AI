import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import { Mail, Lock, User as UserIcon } from 'lucide-react';

const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register({ full_name: fullName, email, password });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-text-primary">
          Create Account
        </h2>
        <p className="text-xs text-text-secondary mt-1">
          Join ShopMind AI to experience intelligent retail
        </p>
      </div>

      {error && <Notice kind="error">{error}</Notice>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          placeholder="Your name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          leftIcon={<UserIcon className="w-4 h-4" />}
        />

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
          placeholder="At least 6 characters"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          hint="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="w-4 h-4" />}
        />

        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Create Account
        </Button>
      </form>

      <div className="text-center text-xs text-text-secondary">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-navy hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default RegisterPage;
