import React, { useState } from 'react';
import { useAuthStore } from '../../store/auth';
import * as authApi from '../../api/auth';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Settings as SettingsIcon, Save } from 'lucide-react';
import Notice from '../../components/ui/Notice';
import { useMeta } from '../../hooks/useMeta';

const SettingsPage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const meta = useMeta();
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError('');
    try {
      const updated = await authApi.updateMe({
        full_name: fullName,
        phone,
      });
      updateUser(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-navy" />
          Settings
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Your profile and the server configuration
        </p>
      </div>

      <Card className="space-y-4">
        <h2 className="text-sm font-semibold text-text-primary border-b border-border pb-3">
          Administrator Profile
        </h2>

        {error && <Notice kind="error">{error}</Notice>}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              disabled
              value={user?.email || ''}
              hint="Email cannot be changed"
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +1 (555) 019-2834"
            />
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">
                Current Role
              </label>
              <div className="pt-2">
                <Badge variant="purple" dot className="text-xs">
                  {user?.role?.toUpperCase()}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            {saved ? (
              <span className="text-xs text-green font-medium">✓ Profile saved successfully!</span>
            ) : <span />}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-sm font-semibold text-text-primary border-b border-border pb-3">
          Running Configuration
        </h2>
        {meta ? (
          <dl className="space-y-2 text-xs">
            {[
              ['AI execution', meta.ai_mode === 'demo' ? 'Demo mode (no AI model is called)' : `Live model: ${meta.llm_model}`],
              ['Payments', 'Simulated. No payment gateway is connected.'],
              ['Database driver', meta.database_driver],
              ['Tax rate', `${meta.tax_rate * 100}%`],
              ['Shipping', `$${meta.shipping_fee}, free over $${meta.free_shipping_over}`],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-4 py-1 border-b border-border/50">
                <dt className="text-text-secondary">{term}</dt>
                <dd className="font-medium text-text-primary text-right">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-xs text-text-secondary">Loading…</p>
        )}
        <p className="text-xs text-text-secondary">These values are set with environment variables on the server.</p>
      </Card>
    </div>
  );
};

export default SettingsPage;
