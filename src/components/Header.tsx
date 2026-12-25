import { History, Moon, QrCode, RotateCcw, Sun } from 'lucide-react';
import type { ThemeMode } from '../types/qr';

interface HeaderProps {
  theme: ThemeMode;
  historyCount: number;
  onToggleTheme: () => void;
  onResetStudio: () => void;
  onJumpToHistory: () => void;
}

export function Header({
  theme,
  historyCount,
  onToggleTheme,
  onResetStudio,
  onJumpToHistory,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <QrCode size={21} strokeWidth={2.2} />
          </div>
          <div className="brand-text">
            <h1 className="brand-title">SnapQR</h1>
            <span className="brand-subtitle">Smart QR Code Studio</span>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="btn-jump-history"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onJumpToHistory}
          >
            <History size={15} />
            <span>History</span>
            <span className="badge-count" aria-label={`${historyCount} saved QR codes`}>
              {historyCount}
            </span>
          </button>

          <button
            id="btn-reset-studio"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onResetStudio}
            title="Reset studio settings to default"
          >
            <RotateCcw size={15} />
            <span className="hide-xs">Reset</span>
          </button>

          <button
            id="btn-toggle-theme"
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
}
