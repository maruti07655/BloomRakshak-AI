import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck, BellRing } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';
import { formatDateTime } from '../utilities/formatters.js';
import { EmptyState } from '../components/common/SkeletonLoader.jsx';

export function NotificationsPage() {
  const { t } = useTranslation();
  const { isDemoMode, demoData, setDemoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [browserPerm, setBrowserPerm] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  const loadNotifications = useCallback(async () => {
    if (isDemoMode && demoData?.notifications) {
      setItems(demoData.notifications);
      return;
    }
    try {
      const resp = await api.get('/notifications');
      setItems(resp.data.data?.notifications || []);
    } catch {
      setItems([]);
    }
  }, [isDemoMode, demoData]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        notifications: (prev?.notifications || []).map((n) => (n._id === id ? { ...n, read: true } : n)),
      }));
      return;
    }
    try {
      await api.patch(`/notifications/${id}/read`);
      loadNotifications();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const handleMarkAll = async () => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        notifications: (prev?.notifications || []).map((n) => ({ ...n, read: true })),
      }));
      return;
    }
    try {
      await api.patch('/notifications/read-all');
      loadNotifications();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await window.Notification.requestPermission();
    setBrowserPerm(result);
    if (result === 'granted') {
      showToast(t('notifications.browserGranted'), 'success');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('notifications.title')}</h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('notifications.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {browserPerm !== 'unsupported' && browserPerm !== 'granted' && (
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#123D2B] cursor-pointer"
            >
              <BellRing className="w-4 h-4 text-[#27865B]" />
              {t('notifications.enableBrowser')}
            </button>
          )}
          {items.some((n) => !n.read) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-[#D9AE65]" />
              {t('notifications.markAllRead')}
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-[#182521]/70 bg-white rounded-xl border border-[#123D2B]/10 px-4 py-2.5">
        {t('notifications.smsDisclaimer')}
      </p>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t('notifications.emptyTitle')}
          description={t('notifications.emptyDesc')}
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.read && handleMarkRead(n._id)}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
                n.read ? 'border-[#123D2B]/10 bg-white/75' : 'border-[#27865B] bg-white shadow-xs'
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#123D2B]">
                  {t(`messages.${n.messageCode}`, { ...(n.params || {}), defaultValue: n.messageCode })}
                </p>
                <p className="text-xs text-[#182521]/60">
                  {formatDateTime(n.createdAt, currentLanguage)}
                </p>
              </div>
              {!n.read && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#27865B] shrink-0 mt-1.5" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
