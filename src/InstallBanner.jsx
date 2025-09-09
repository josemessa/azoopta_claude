import React from 'react'

const LS_KEY = 'pwa_install_banner_dismissed'

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream

export default function InstallBanner() {
  const [visible, setVisible] = React.useState(false)
  const [deferred, setDeferred] = React.useState(null)
  const ios = isIOS()

  React.useEffect(() => {
    if (isStandalone() || localStorage.getItem(LS_KEY) === '1') return

    if (ios) {
      // iOS no tiene beforeinstallprompt → mostramos guía
      setVisible(true)
      return
    }

    const onBIP = (e) => { e.preventDefault(); setDeferred(e); setVisible(true) }
    const onInstalled = () => setVisible(false)
    window.addEventListener('beforeinstallprompt', onBIP)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBIP)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [ios])

  if (!visible) return null

  const close = () => { localStorage.setItem(LS_KEY, '1'); setVisible(false); setDeferred(null) }
  const install = async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice } catch {} close() }

  return (
    <div className="pwa-banner" role="dialog" aria-live="polite" aria-label="Instalar aplicación">
      <div className="pwa-banner__content">
        <div className="pwa-banner__text">
          <strong>¿Quieres instalar esta app?</strong>
          {ios
            ? <p className="pwa-banner__hint">En iPhone: pulsa <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>.</p>
            : <p className="pwa-banner__hint">Tendrás icono y apertura a pantalla completa.</p>
          }
        </div>
        <div className="pwa-banner__actions">
          {!ios && <button className="pwa-btn pwa-btn--primary" onClick={install}>Instalar</button>}
          <button className="pwa-btn pwa-btn--ghost" onClick={close}>Ahora no</button>
        </div>
      </div>
    </div>
  )
}
