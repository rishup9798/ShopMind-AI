import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../api/store';
import { useAuthStore } from '../store/auth';
import { dateTime } from '../lib/format';

const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  const key = ['notifications', userId];

  const { data = [] } = useQuery({ queryKey: key, queryFn: notificationsApi.list, refetchInterval: 30_000, enabled: !!userId });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const markRead = useMutation({ mutationFn: notificationsApi.markRead, onSuccess: refresh });
  const markAll = useMutation({ mutationFn: notificationsApi.markAllRead, onSuccess: refresh });
  const unread = data.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label={`Notifications (${unread} unread)`}
        aria-expanded={open}
        className="relative p-2 rounded-lg text-text-secondary hover:text-navy hover:bg-background"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 bg-error text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-2 right-2 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 z-50 bg-white border border-border rounded-xl shadow-lg">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && (
              <button onClick={() => markAll.mutate()} className="text-xs text-navy hover:underline">Mark all read</button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto divide-y divide-border">
            {data.length === 0 && <li className="p-4 text-xs text-text-secondary">Nothing yet.</li>}
            {data.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => !n.is_read && markRead.mutate(n.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-background ${n.is_read ? 'opacity-60' : ''}`}
                >
                  <span className="block text-xs font-semibold text-text-primary">{n.title}</span>
                  <span className="block text-xs text-text-secondary">{n.message}</span>
                  <span className="block text-[10px] text-text-secondary/70 mt-1">{dateTime(n.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
