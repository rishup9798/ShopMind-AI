import React, { useState } from 'react';
import { useAuthStore } from '../../store/auth';
import * as authApi from '../../api/auth';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Notice from '../../components/ui/Notice';
import { Save } from 'lucide-react';

const CustomerProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const updated = await authApi.updateMe({ full_name: fullName, phone });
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
    <Card className="space-y-4 max-w-xl">
      <h2 className="text-sm font-semibold text-text-primary border-b border-border pb-3">
        Profile Settings
      </h2>

      {error && <Notice kind="error">{error}</Notice>}
      <form onSubmit={handleSave} className="space-y-4">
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
          hint="Registered account email"
        />
        <Input
          label="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. +1 555-0199"
        />

        <div className="flex items-center justify-between pt-4 border-t border-border">
          {saved && (
            <span className="text-xs text-green font-medium">✓ Profile updated successfully!</span>
          )}
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={loading}
            leftIcon={<Save className="w-3.5 h-3.5" />}
          >
            Update Profile
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default CustomerProfilePage;
