import { AlignLeft, Globe, Mail, Phone, Wifi } from 'lucide-react';
import { CONTENT_TYPE_META, type QRContentType } from '../types/qr';

interface ContentTypeTabsProps {
  activeType: QRContentType;
  onChange: (type: QRContentType) => void;
}

const TAB_ITEMS: Array<{ type: QRContentType; icon: typeof Globe }> = [
  { type: 'url', icon: Globe },
  { type: 'text', icon: AlignLeft },
  { type: 'email', icon: Mail },
  { type: 'phone', icon: Phone },
  { type: 'wifi', icon: Wifi },
];

export function ContentTypeTabs({ activeType, onChange }: ContentTypeTabsProps) {
  return (
    <div
      className="type-tablist"
      role="tablist"
      aria-label="QR code content type"
    >
      {TAB_ITEMS.map(({ type, icon: Icon }) => {
        const isActive = activeType === type;
        const meta = CONTENT_TYPE_META[type];
        return (
          <button
            key={type}
            id={`tab-type-${type}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-type-${type}`}
            className={`type-tab ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(type)}
          >
            <Icon size={16} />
            <span>{meta.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
