import React from 'react'

const LS_DISMISS_KEY = 'pwa_install_banner_dismissed_until'

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
const isAndroid = () => /Android/i.test(navigator.userAgent) && !isIOS()

function isSnoozed() {
  try {
    const v = localStorage.getItem(LS_DISMISS_KEY)
    if (!v) return false
    const until = Number(v)
    return Number.isFinite(until) && Date.now() < until
  } catch {
    return false
  }
}

function snooze(days) {
  try {
    const ms = days * 24 * 60 * 60 * 1000
    localStorage.setItem(LS_DISMISS_KEY, String(Date.now() + ms))
  } catch {}
}

export default function InstallBanner({ snoozeDays = 14 }) {
  const [deferred, setDeferred] = React.useState(null)
  const [installReady, setInstallReady] = React.useState(false)
  const [visible, setVisible] = React.useState(false)

  const ios = isIOS()
  const android = isAndroid()

  React.useEffect(() => {
    if (isStandalone() || isSnoozed()) {
      setVisible(false)
      return
    }

    if (ios) {
      setVisible(true)
      return
    }

    if (android) {
      setVisible(true)

      const onBIP = (e) => {
        e.preventDefault()
        setDeferred(e)
        setInstallReady(true)
      }

      const onInstalled = () => {
        setVisible(false)
        try { localStorage.removeItem(LS_DISMISS_KEY) } catch {}
      }

      window.addEventListener('beforeinstallprompt', onBIP)
      window.addEventListener('appinstalled', onInstalled)
      return () => {
        window.removeEventListener('beforeinstallprompt', onBIP)
        window.removeEventListener('appinstalled', onInstalled)
      }
    }
  }, [ios, android])

  if (!visible) return null

  const handleInstall = async () => {
    if (!deferred) return
    deferred.prompt()
    try {
      await deferred.userChoice
    } catch {}
  }

  const handleSkip = () => {
    snooze(snoozeDays)
    setVisible(false)
  }

  return (
    <div className="pwa-banner" role="dialog" aria-live="polite" aria-label="Instalar aplicación">
      <div className="pwa-banner__content">
        {/* ICONO */}
        <img
          src="/icon512.png"
          alt="Azoopta"
          className="pwa-banner__icon mx-auto"
          width={64}
          height={64}
        />

        <div className="pwa-banner__text">
          <strong>¿Quieres instalar Azoopta en tu móvil?</strong>
          {ios ? (
            <p className="pwa-banner__hint">
              Pulsa <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>.
            </p>
          ) : (
            <>
              <p className="pwa-banner__hint">
                Añadiremos un icono a tu pantalla de inicio.
              </p>
              {!installReady && (
                <p className="pwa-banner__hint" style={{ opacity: 0.85 }}>
                  Preparando instalador… (espera un momento)
                </p>
              )}
            </>
          )}
        </div>

        <div className="pwa-banner__actions">
          {!ios && (
            <button
              className="pwa-btn pwa-btn--primary"
              onClick={handleInstall}
              disabled={!installReady}
            >
              {installReady ? 'Instalar' : 'Instalar (no listo)'}
            </button>
          )}
          <button
            className="btn btn-warning"
            onClick={handleSkip}
            aria-label="No mostrar durante un tiempo"
          >
            Ahora no
          </button>
        </div>
      </div>
    </div>
  )
}
