import { useState } from 'react'
import { AlertCircle, CheckCircle2, Database, Eye, EyeOff, Loader2, LogOut, X } from 'lucide-react'

export default function ConnectionModal({
  open,
  onClose,
  uri,
  username,
  password,
  hasDefaultPassword,
  onUriChange,
  onUsernameChange,
  onPasswordChange,
  onConnect,
  onDisconnect,
  connecting,
  connected,
  connectionError,
  indexStatus,
}) {
  const [showPassword, setShowPassword] = useState(false)

  if (!open) return null

  const handleSubmit = async (event) => {
    event.preventDefault()
    await onConnect()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div className="modal-title">
            <div className="modal-icon">
              <Database size={18} />
            </div>
            <div>
              <h3>Koneksi Database Neo4j</h3>
              <p>Atur kredensial instance lokal atau Neo4j Aura Anda.</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="input-block">
            <span>Bolt URI</span>
            <input
              type="text"
              value={uri}
              onChange={(e) => onUriChange(e.target.value)}
              placeholder="bolt://localhost:7687"
              required
            />
          </label>

          <div className="input-row-2">
            <label className="input-block">
              <span>Username</span>
              <input
                type="text"
                value={username}
                onChange={(e) => onUsernameChange(e.target.value)}
                placeholder="neo4j"
                required
              />
            </label>

            <label className="input-block">
              <span>Password</span>
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  placeholder={hasDefaultPassword ? 'Tersimpan di .env' : 'Password'}
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>
          </div>

          {connectionError && (
            <div className="banner banner-error">
              <AlertCircle size={16} />
              <span>{connectionError}</span>
            </div>
          )}

          {connected && !connectionError && (
            <div className="banner banner-success">
              <CheckCircle2 size={16} />
              <span>
                Neo4j terhubung
                {indexStatus?.found ? ` · ${indexStatus.name} (${indexStatus.state})` : ''}
              </span>
            </div>
          )}

          <div className="modal-footer">
            {connected && (
              <button
                type="button"
                className="btn-secondary"
                onClick={onDisconnect}
                disabled={connecting}
              >
                <LogOut size={15} />
                <span>Putuskan</span>
              </button>
            )}
            <button type="submit" className="btn-glow" disabled={connecting}>
              {connecting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Menghubungkan...</span>
                </>
              ) : (
                <span>{connected ? 'Perbarui Koneksi' : 'Hubungkan Sekarang'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
