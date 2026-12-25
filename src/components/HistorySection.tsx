import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Download,
  FileCode2,
  History,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONTENT_TYPE_META,
  type QRContentType,
  type QRHistoryItem,
} from '../types/qr';
import { sanitizeFilename } from '../utils/qrPayload';
import {
  buildQRCodeSvg,
  downloadQRCodePng,
  downloadQRCodeSvg,
} from '../utils/qrRenderer';

interface HistorySectionProps {
  items: QRHistoryItem[];
  editingHistoryId: string | null;
  canSaveCurrent: boolean;
  onRegenerate: (item: QRHistoryItem) => void;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onSaveCurrent: () => void;
  onNotify: (toast: {
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    description?: string;
  }) => void;
}

const FILTER_OPTIONS: Array<{ value: 'all' | QRContentType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'url', label: 'URL' },
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'wifi', label: 'Wi-Fi' },
];

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function HistoryThumbnail({ item }: { item: QRHistoryItem }) {
  const svg = useMemo(() => {
    try {
      return buildQRCodeSvg(item.payload, {
        ...item.style,
        size: 120,
        margin: Math.min(2, item.style.margin),
      }).svgString;
    } catch {
      return null;
    }
  }, [item.payload, item.style]);

  return (
    <div
      className={`history-qr-thumb ${item.style.transparentBg ? 'is-transparent' : ''}`}
      style={{
        backgroundColor: item.style.transparentBg ? undefined : item.style.bgColor,
      }}
      aria-hidden="true"
    >
      {svg && <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  );
}

export function HistorySection({
  items,
  editingHistoryId,
  canSaveCurrent,
  onRegenerate,
  onRename,
  onDelete,
  onClearAll,
  onSaveCurrent,
  onNotify,
}: HistorySectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | QRContentType>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.payload.toLowerCase().includes(q) ||
        CONTENT_TYPE_META[item.type].label.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, typeFilter]);

  const startRename = (item: QRHistoryItem) => {
    setRenamingId(item.id);
    setRenameDraft(item.name);
  };

  const commitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      onNotify({
        type: 'warning',
        title: 'Name cannot be empty',
      });
      return;
    }
    onRename(id, trimmed);
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleQuickPng = async (item: QRHistoryItem) => {
    try {
      const filename = sanitizeFilename(item.name);
      await downloadQRCodePng(item.payload, item.style, filename);
      onNotify({
        type: 'success',
        title: 'PNG downloaded',
        description: `${filename}.png`,
      });
    } catch {
      onNotify({ type: 'error', title: 'Could not export PNG' });
    }
  };

  const handleQuickSvg = (item: QRHistoryItem) => {
    try {
      const filename = sanitizeFilename(item.name);
      downloadQRCodeSvg(item.payload, item.style, filename);
      onNotify({
        type: 'success',
        title: 'SVG downloaded',
        description: `${filename}.svg`,
      });
    } catch {
      onNotify({ type: 'error', title: 'Could not export SVG' });
    }
  };

  return (
    <section
      id="history-section"
      className="history-section"
      aria-labelledby="history-heading"
    >
      <div className="history-header">
        <div className="history-title-group">
          <History size={20} />
          <h2 id="history-heading" className="history-title">
            Saved History
          </h2>
          <span className="badge-count">{items.length}</span>
        </div>

        {items.length > 0 && (
          <div>
            {confirmClearAll ? (
              <div className="confirm-bar" role="alert">
                <span>Clear all {items.length} items?</span>
                <button
                  id="btn-confirm-clear-history"
                  type="button"
                  className="btn btn-danger-soft btn-xs"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                >
                  Confirm
                </button>
                <button
                  id="btn-cancel-clear-history"
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setConfirmClearAll(false)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                id="btn-clear-history"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmClearAll(true)}
              >
                <Trash2 size={14} />
                <span>Clear All</span>
              </button>
            )}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="history-toolbar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" aria-hidden="true" />
            <input
              id="input-history-search"
              type="search"
              className="input search-input"
              placeholder="Search saved QR codes..."
              aria-label="Search saved QR codes"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                id="btn-clear-history-search"
                type="button"
                className="input-action-btn"
                style={{ top: '50%', transform: 'translateY(-50%)' }}
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="filter-pills" role="group" aria-label="Filter history by type">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                id={`btn-filter-${opt.value}`}
                type="button"
                className={`filter-pill ${typeFilter === opt.value ? 'is-active' : ''}`}
                aria-pressed={typeFilter === opt.value}
                onClick={() => setTypeFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="history-empty">
          <History size={28} color="var(--text-muted)" />
          <h3 className="history-empty-title">No saved QR codes yet</h3>
          <p className="history-empty-desc">
            Save any generated QR code to keep its colors, size, logo, and data locally
            in your browser for instant reuse.
          </p>
          {canSaveCurrent && (
            <button
              id="btn-empty-save-current"
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 4 }}
              onClick={onSaveCurrent}
            >
              <BookmarkPlus size={15} />
              <span>Save Current QR Code</span>
            </button>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="history-empty">
          <Search size={26} color="var(--text-muted)" />
          <h3 className="history-empty-title">No matching QR codes</h3>
          <p className="history-empty-desc">
            Try another search term or switch back to all content types.
          </p>
          <button
            id="btn-reset-history-filters"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearchQuery('');
              setTypeFilter('all');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="history-grid" data-testid="history-list">
          {filteredItems.map((item) => {
            const isRenaming = renamingId === item.id;
            const isEditing = editingHistoryId === item.id;

            return (
              <article
                key={item.id}
                className={`history-card ${isEditing ? 'is-editing' : ''}`}
                data-testid={`history-card-${item.id}`}
              >
                <div className="history-card-top">
                  <HistoryThumbnail item={item} />

                  <div className="history-card-body">
                    <div className="history-badges">
                      <span className="type-badge">
                        {CONTENT_TYPE_META[item.type].shortLabel}
                      </span>
                      <span className="history-time">
                        {formatRelativeTime(item.updatedAt)}
                      </span>
                    </div>

                    {isRenaming ? (
                      <div className="rename-row">
                        <input
                          id={`input-rename-${item.id}`}
                          type="text"
                          className="input rename-input"
                          value={renameDraft}
                          autoFocus
                          aria-label="Rename QR code"
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitRename(item.id);
                            } else if (e.key === 'Escape') {
                              setRenamingId(null);
                              setRenameDraft('');
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-icon-sm"
                          aria-label="Save name"
                          onClick={() => commitRename(item.id)}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon-sm"
                          aria-label="Cancel rename"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameDraft('');
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="history-name-row">
                        <h3 className="history-name" title={item.name}>
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon-sm"
                          aria-label={`Rename ${item.name}`}
                          title="Rename"
                          onClick={() => startRename(item)}
                        >
                          <Pencil size={13} />
                        </button>
                      </div>
                    )}

                    <div className="history-payload" title={item.payload}>
                      {item.payload}
                    </div>
                    <div className="history-specs">
                      {item.style.size}px · ECC {item.style.errorCorrection}
                      {item.style.logoDataUrl ? ' · Logo' : ''}
                    </div>
                  </div>
                </div>

                <div className="history-card-actions">
                  <div className="history-card-actions-left">
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => onRegenerate(item)}
                    >
                      <RefreshCw size={13} />
                      <span>Regenerate</span>
                    </button>
                  </div>

                  <div className="history-card-actions-right">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      title="Download PNG"
                      onClick={() => void handleQuickPng(item)}
                    >
                      <Download size={13} />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      title="Download SVG"
                      onClick={() => handleQuickSvg(item)}
                    >
                      <FileCode2 size={13} />
                      <span>SVG</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      aria-label={`Delete ${item.name}`}
                      title="Delete item"
                      onClick={() => onDelete(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
