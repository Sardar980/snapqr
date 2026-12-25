import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Info, X } from 'lucide-react';
import type { QRContentType, QRFormData, WifiEncryption } from '../types/qr';
import type { PayloadResult } from '../utils/qrPayload';

interface ContentFormProps {
  activeType: QRContentType;
  formData: QRFormData;
  payloadResult: PayloadResult;
  onChange: (updater: (prev: QRFormData) => QRFormData) => void;
}

export function ContentForm({
  activeType,
  formData,
  payloadResult,
  onChange,
}: ContentFormProps) {
  const [showWifiPassword, setShowWifiPassword] = useState(false);

  return (
    <div
      id={`panel-type-${activeType}`}
      role="tabpanel"
      aria-labelledby={`tab-type-${activeType}`}
      className="form-stack"
    >
      {activeType === 'url' && (
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="input-url" className="field-label">
              Website URL
            </label>
            <span className="field-hint">Auto-prefixes https://</span>
          </div>
          <div className="input-with-action">
            <input
              id="input-url"
              type="url"
              className="input input-mono"
              placeholder="https://example.com"
              value={formData.url.value}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, url: { value: e.target.value } }))
              }
              autoComplete="url"
            />
            {formData.url.value && (
              <button
                id="btn-clear-url"
                type="button"
                className="input-action-btn"
                aria-label="Clear URL"
                onClick={() => onChange((prev) => ({ ...prev, url: { value: '' } }))}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      )}

      {activeType === 'text' && (
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="input-text" className="field-label">
              Plain Text or Message
            </label>
            <span className="field-hint">
              {formData.text.value.length} chars · {payloadResult.byteLength} bytes
            </span>
          </div>
          <textarea
            id="input-text"
            className="textarea"
            rows={4}
            placeholder="Write a note, promo code, meeting instructions, or contact snippet..."
            value={formData.text.value}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, text: { value: e.target.value } }))
            }
          />
        </div>
      )}

      {activeType === 'email' && (
        <>
          <div className="form-row-2">
            <div className="field">
              <label htmlFor="input-email-to" className="field-label">
                Recipient Email
              </label>
              <input
                id="input-email-to"
                type="email"
                className="input"
                placeholder="hello@snapqr.studio"
                value={formData.email.to}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    email: { ...prev.email, to: e.target.value },
                  }))
                }
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="input-email-subject" className="field-label">
                Subject (optional)
              </label>
              <input
                id="input-email-subject"
                type="text"
                className="input"
                placeholder="Project Inquiry"
                value={formData.email.subject}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    email: { ...prev.email, subject: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="input-email-body" className="field-label">
              Message Body (optional)
            </label>
            <textarea
              id="input-email-body"
              className="textarea"
              rows={3}
              placeholder="Hi team, I scanned your QR code..."
              value={formData.email.body}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  email: { ...prev.email, body: e.target.value },
                }))
              }
            />
          </div>
        </>
      )}

      {activeType === 'phone' && (
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="input-phone" className="field-label">
              Phone Number
            </label>
            <span className="field-hint">Include country code (e.g. +1)</span>
          </div>
          <div className="input-with-action">
            <input
              id="input-phone"
              type="tel"
              className="input input-mono"
              placeholder="+1 (555) 234-5678"
              value={formData.phone.number}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, phone: { number: e.target.value } }))
              }
              autoComplete="tel"
            />
            {formData.phone.number && (
              <button
                id="btn-clear-phone"
                type="button"
                className="input-action-btn"
                aria-label="Clear phone number"
                onClick={() => onChange((prev) => ({ ...prev, phone: { number: '' } }))}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      )}

      {activeType === 'wifi' && (
        <>
          <div className="form-row-2">
            <div className="field">
              <label htmlFor="input-wifi-ssid" className="field-label">
                Network Name (SSID)
              </label>
              <input
                id="input-wifi-ssid"
                type="text"
                className="input"
                placeholder="Studio_Guest_5G"
                value={formData.wifi.ssid}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    wifi: { ...prev.wifi, ssid: e.target.value },
                  }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="select-wifi-encryption" className="field-label">
                Security Protocol
              </label>
              <select
                id="select-wifi-encryption"
                className="select"
                value={formData.wifi.encryption}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    wifi: {
                      ...prev.wifi,
                      encryption: e.target.value as WifiEncryption,
                    },
                  }))
                }
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP (Legacy)</option>
                <option value="nopass">Open (No password)</option>
              </select>
            </div>
          </div>

          {formData.wifi.encryption !== 'nopass' && (
            <div className="field">
              <label htmlFor="input-wifi-password" className="field-label">
                Network Password
              </label>
              <div className="input-with-action">
                <input
                  id="input-wifi-password"
                  type={showWifiPassword ? 'text' : 'password'}
                  className="input input-mono"
                  placeholder="Enter Wi-Fi password"
                  value={formData.wifi.password}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      wifi: { ...prev.wifi, password: e.target.value },
                    }))
                  }
                />
                <button
                  id="btn-toggle-wifi-password"
                  type="button"
                  className="input-action-btn"
                  aria-label={showWifiPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowWifiPassword((prev) => !prev)}
                >
                  {showWifiPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          )}

          <div className="switch-row">
            <div className="switch-label-group">
              <span className="switch-title">Hidden SSID</span>
              <span className="switch-desc">
                Enable if this network does not broadcast its name
              </span>
            </div>
            <button
              id="switch-wifi-hidden"
              type="button"
              role="switch"
              aria-checked={formData.wifi.hidden}
              aria-label="Hidden Wi-Fi network"
              className="switch"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  wifi: { ...prev.wifi, hidden: !prev.wifi.hidden },
                }))
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </>
      )}

      {!payloadResult.valid && payloadResult.error && (
        <div className="status-banner is-info" role="status">
          <div className="status-banner-content">
            <Info size={16} />
            <span>{payloadResult.error}</span>
          </div>
        </div>
      )}

      {payloadResult.valid && payloadResult.warning && (
        <div className="status-banner is-caution" role="status">
          <div className="status-banner-content">
            <AlertCircle size={16} />
            <span>{payloadResult.warning}</span>
          </div>
        </div>
      )}
    </div>
  );
}
