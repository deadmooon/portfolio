'use client'

import { useState } from 'react'

// Routes through /go/spotify so the click is logged before redirecting to Spotify.
const SPOTIFY_URL = '/go/spotify'

export default function MobilePopup() {
  const [open, setOpen] = useState(true)
  if (!open) return null

  return (
    <div
      role="dialog"
      aria-label="ayberkayd.in"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        background: 'rgba(3, 4, 6, 0.72)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        fontFamily: 'var(--font-jetbrains), monospace',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 340,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
        }}
      >
        {/* window title bar — OS/app popup look */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            borderBottom: '1px solid var(--border)',
            background: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#ff5f57' }} />
          <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#febc2e' }} />
          <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#28c840' }} />
          <span style={{ marginLeft: 'auto', color: 'var(--text-dim)', fontSize: 11 }}>popup</span>
          <button
            onClick={() => setOpen(false)}
            aria-label="close"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: 18,
              lineHeight: 1,
              cursor: 'pointer',
              padding: 0,
              marginLeft: 8,
            }}
          >
            ×
          </button>
        </div>

        {/* body */}
        <div style={{ padding: '30px 20px 26px', textAlign: 'center' }}>
          <div
            style={{
              fontSize: '1.65rem',
              fontWeight: 700,
              color: 'var(--prompt)',
              letterSpacing: '0.02em',
            }}
          >
            ayberkayd.in
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
            Ayberk Aydın
          </div>

          <a
            href={SPOTIFY_URL}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 9,
              marginTop: 24,
              padding: '13px 18px',
              borderRadius: 9999,
              background: '#1DB954',
              color: '#06120a',
              fontWeight: 700,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.48.66.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141 4.32-1.32 9.72-.6 13.56 1.56.361.181.54.78.181 1.261zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
            </svg>
            Spotify
          </a>
        </div>
      </div>
    </div>
  )
}
