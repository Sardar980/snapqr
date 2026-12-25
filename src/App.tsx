import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';
import { ContentForm } from './components/ContentForm';
import { ContentTypeTabs } from './components/ContentTypeTabs';
import { Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import { QRPreviewCard } from './components/QRPreviewCard';
import { StyleCustomizer } from './components/StyleCustomizer';
import { ToastContainer } from './components/ToastContainer';
import {
  CONTENT_TYPE_META,
  DEFAULT_FORM_DATA,
  DEFAULT_STYLE_CONFIG,
  type QRContentType,
  type QRFormData,
  type QRHistoryItem,
  type QRStyleConfig,
  type ThemeMode,
  type ToastItem,
} from './types/qr';
import { buildQRPayload, suggestQRTitle } from './utils/qrPayload';
import {
  createHistoryId,
  loadHistory,
  loadTheme,
  saveHistory,
  saveTheme,
} from './utils/storage';

function cloneFormData(data: QRFormData): QRFormData {
  return {
    url: { ...data.url },
    text: { ...data.text },
    email: { ...data.email },
    phone: { ...data.phone },
    wifi: { ...data.wifi },
  };
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeType, setActiveType] = useState<QRContentType>('url');
  const [formData, setFormData] = useState<QRFormData>(() =>
    cloneFormData(DEFAULT_FORM_DATA)
  );
  const [style, setStyle] = useState<QRStyleConfig>(() => ({
    ...DEFAULT_STYLE_CONFIG,
  }));
  const [qrName, setQrName] = useState('');
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<QRHistoryItem[]>(() => loadHistory());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existing = toastTimersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = createHistoryId();
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      const duration = toast.actionLabel ? 6000 : 3600;
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      toastTimersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  const persistHistory = useCallback(
    (nextHistory: QRHistoryItem[]): boolean => {
      const res = saveHistory(nextHistory);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Storage limit reached',
          description: res.error,
        });
        return false;
      }
      setHistory(nextHistory);
      return true;
    },
    [pushToast]
  );

  const payloadResult = useMemo(
    () => buildQRPayload(activeType, formData),
    [activeType, formData]
  );

  const suggestedName = useMemo(
    () => suggestQRTitle(activeType, formData),
    [activeType, formData]
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleResetStudio = () => {
    setActiveType('url');
    setFormData(cloneFormData(DEFAULT_FORM_DATA));
    setStyle({ ...DEFAULT_STYLE_CONFIG });
    setQrName('');
    setEditingHistoryId(null);
    pushToast({
      type: 'info',
      title: 'Studio reset',
      description: 'Content and appearance restored to defaults.',
    });
  };

  const handleJumpToHistory = () => {
    const el = document.getElementById('history-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveToHistory = (mode: 'new' | 'update') => {
    if (!payloadResult.valid || !payloadResult.payload) {
      pushToast({
        type: 'warning',
        title: 'Cannot save empty QR code',
        description: payloadResult.error,
      });
      return;
    }

    const now = Date.now();
    const resolvedName = qrName.trim() || suggestedName;

    if (mode === 'update' && editingHistoryId) {
      const updatedList = history
        .map((item) =>
          item.id === editingHistoryId
            ? {
                ...item,
                name: resolvedName,
                type: activeType,
                payload: payloadResult.payload,
                formData: cloneFormData(formData),
                style: { ...style },
                updatedAt: now,
              }
            : item
        )
        .sort((a, b) => b.updatedAt - a.updatedAt);

      if (persistHistory(updatedList)) {
        setQrName(resolvedName);
        pushToast({
          type: 'success',
          title: 'History item updated',
          description: `"${resolvedName}" saved locally.`,
        });
      }
      return;
    }

    const newItem: QRHistoryItem = {
      id: createHistoryId(),
      name: resolvedName,
      type: activeType,
      payload: payloadResult.payload,
      formData: cloneFormData(formData),
      style: { ...style },
      createdAt: now,
      updatedAt: now,
    };

    const nextHistory = [newItem, ...history];
    if (persistHistory(nextHistory)) {
      setEditingHistoryId(newItem.id);
      setQrName(resolvedName);
      pushToast({
        type: 'success',
        title: 'Saved to history',
        description: `"${resolvedName}" is now stored in your local vault.`,
      });
    }
  };

  const handleRegenerate = (item: QRHistoryItem) => {
    setActiveType(item.type);
    setFormData(cloneFormData(item.formData));
    setStyle({ ...item.style });
    setQrName(item.name);
    setEditingHistoryId(item.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast({
      type: 'info',
      title: 'Loaded into studio',
      description: `Regenerated "${item.name}" with its saved settings.`,
    });
  };

  const handleRenameHistory = (id: string, newName: string) => {
    const nextHistory = history.map((item) =>
      item.id === id ? { ...item, name: newName, updatedAt: Date.now() } : item
    );
    if (persistHistory(nextHistory)) {
      if (editingHistoryId === id) {
        setQrName(newName);
      }
      pushToast({
        type: 'success',
        title: 'Renamed QR code',
        description: `Updated label to "${newName}".`,
      });
    }
  };

  const handleDeleteHistory = (id: string) => {
    const target = history.find((item) => item.id === id);
    if (!target) return;
    const previousHistory = history;
    const nextHistory = history.filter((item) => item.id !== id);
    if (persistHistory(nextHistory)) {
      if (editingHistoryId === id) {
        setEditingHistoryId(null);
      }
      pushToast({
        type: 'info',
        title: 'Removed from history',
        description: `"${target.name}" was deleted.`,
        actionLabel: 'Undo',
        onAction: () => {
          persistHistory(previousHistory);
          pushToast({
            type: 'success',
            title: 'Item restored',
            description: `"${target.name}" is back in history.`,
          });
        },
      });
    }
  };

  const handleClearAllHistory = () => {
    const previousHistory = history;
    if (persistHistory([])) {
      setEditingHistoryId(null);
      pushToast({
        type: 'info',
        title: 'History cleared',
        description: `${previousHistory.length} items removed.`,
        actionLabel: 'Undo',
        onAction: () => {
          persistHistory(previousHistory);
          pushToast({
            type: 'success',
            title: 'History restored',
          });
        },
      });
    }
  };

  return (
    <div className="app-shell">
      <Header
        theme={theme}
        historyCount={history.length}
        onToggleTheme={handleToggleTheme}
        onResetStudio={handleResetStudio}
        onJumpToHistory={handleJumpToHistory}
      />

      <main className="app-main">
        <div className="studio-grid">
          <div className="studio-column-left">
            <section className="panel-card" aria-label="QR code content">
              <div className="panel-header">
                <h2 className="panel-heading">
                  <QrCode size={17} />
                  <span>QR Content</span>
                </h2>
                <span className="panel-meta">
                  {CONTENT_TYPE_META[activeType].description}
                </span>
              </div>

              <ContentTypeTabs activeType={activeType} onChange={setActiveType} />

              <ContentForm
                activeType={activeType}
                formData={formData}
                payloadResult={payloadResult}
                onChange={setFormData}
              />
            </section>

            <StyleCustomizer
              style={style}
              onChange={setStyle}
              onNotify={pushToast}
            />
          </div>

          <div className="studio-column-right">
            <QRPreviewCard
              qrName={qrName}
              suggestedName={suggestedName}
              editingHistoryId={editingHistoryId}
              payloadResult={payloadResult}
              style={style}
              onNameChange={setQrName}
              onSaveToHistory={handleSaveToHistory}
              onCancelEditing={() => setEditingHistoryId(null)}
              onNotify={pushToast}
            />
          </div>
        </div>

        <HistorySection
          items={history}
          editingHistoryId={editingHistoryId}
          canSaveCurrent={payloadResult.valid}
          onRegenerate={handleRegenerate}
          onRename={handleRenameHistory}
          onDelete={handleDeleteHistory}
          onClearAll={handleClearAllHistory}
          onSaveCurrent={() => handleSaveToHistory('new')}
          onNotify={pushToast}
        />
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>SnapQR — Smart QR Code Studio</span>
          <span>100% client-side generation · History stored locally in your browser</span>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
