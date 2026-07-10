import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import './AlertToast.css';
import { useAuth } from './AuthContext';

export type AlertLevel = 'info' | 'warning' | 'error';

export interface AlertItem {
  sensor_id: string;
  level: AlertLevel;
  title: string;
  message: string;
  ts: any;
  read?: boolean;
}

interface ToastItem {
  sensor_id: string;   // 키 — 동일 sensor_id면 덮어씀
  level: AlertLevel;
  title: string;
  message: string;
  ts: any;
}

interface AlertContextType {
  alerts: AlertItem[];
  badgeCount: number;
  addAlert: (alert: AlertItem) => void;
  markAllRead: () => void;
  clearAlerts: () => void;
}

const AlertContext = createContext<AlertContextType | null>(null);

const Toast = ({ toast, onDismiss }: { toast: ToastItem; onDismiss: (sensor_id: string) => void }) => (
  <div className={`alert-toast alert-toast-${toast.level}`}>
    <div className="alert-toast-header">
      <span className={`alert-toast-dot alert-toast-dot-${toast.level}`} />
      <span className="alert-toast-title">{toast.title}</span>
      <span className="alert-toast-ts">
        {new Date(toast.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
      <button className="alert-toast-close" onClick={() => onDismiss(toast.sensor_id)}>✕</button>
    </div>
    {toast.message && <div className="alert-toast-message">{toast.message}</div>}
  </div>
);

export const AlertProvider = ({ children }: { children: React.ReactNode }) => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [badgeCount, setBadgeCount] = useState(0);
  const { isAuthenticated } = useAuth();

  // sensor_id별 최신 토스트 1개 유지 — Record<sensor_id, ToastItem>
  const [toastMap, setToastMap] = useState<Record<string, ToastItem>>({});

  // 로그아웃 시 알림/토스트 초기화
  useEffect(() => {
    if (!isAuthenticated) {
      setAlerts([]);
      setBadgeCount(0);
      setToastMap({});
    }
  }, [isAuthenticated]);

  const dismissToast = useCallback((sensor_id: string) => {
    setToastMap((prev) => {
      const next = { ...prev };
      delete next[sensor_id];
      return next;
    });
  }, []);

  const addAlert = useCallback((alert: AlertItem) => {
    setAlerts((prev) => [
      { ...alert, read: false },
      ...prev,
    ].slice(0, 999));

    setBadgeCount((prev) => prev + 1);


    if (alert.level === 'error') {
      setToastMap((prev) => ({
        ...prev,
        [alert.sensor_id]: alert
      }));
    }
  }, []);

  const markAllRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    setBadgeCount(0);
    setToastMap({});
  }, []);

  const toastList = Object.values(toastMap);

  return (
    <AlertContext.Provider value={{ alerts, badgeCount, addAlert, markAllRead, clearAlerts }}>
      {children}
      <div className="alert-toast-container">
        {toastList.map((t) => (
          <Toast key={t.sensor_id} toast={t} onDismiss={dismissToast} />
        ))}
      </div>
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlert must be used within AlertProvider');
  return ctx;
};

