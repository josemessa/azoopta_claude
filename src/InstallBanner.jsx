import React from 'react'

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
const isAndroid = () => /Android/i.test(navigator.userAgent) && !isIOS()

export default function InstallBanner() {
  const [deferred, setDeferred] = React.useState(null)
  const [installReady, setInstallReady] = React.useState(false)
  const [visible, setVisible] = React.useState(false)

  const ios = isIOS()
  const android = isAndroid()

  React.useEffect(() => {
    // Si ya está instalada, no mostrar nada
    if (isStandalone()) {
      setVisible(false)
      return
    }

    if (ios) {
      // En iOS mostramos siempre el banner con la guía
      setVisible(true)
      return
    }

    if (android) {
      // En Android mostramos siempre el banner personalizado
      setVisible(true)

      const onBIP = (e) => {
        e.preventDefault()
        setDeferred(e)
        setInstallReady(true) // habilita el botón Instalar
      }

      const onInstalled = () => {
        // Si el usuario instala, ocultamos el banner
        setVisible(false)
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

  const install = async () => {
    if (!deferred) return
    deferred.prompt()
    try {
      await deferred.userChoice // { outcome: 'accepted' | 'dismissed' }
    } catch {}
    // Si se instala o rechaza, dejamos visible hasta que realmente quede instalada
  }

  return (
    <div className="pwa-banner" role="dialog" aria-live="polite" aria-label="Instalar aplicación">
      <div className="pwa-banner__content">
        <div className="pwa-banner__text">
          <strong>¿Quieres instalar Azoopta en tu movil?</strong>
          {ios ? (
            <p className="pwa-banner__hint">
              En iPhone: pulsa <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>.
            </p>
          ) : (
            <>
              <p className="pwa-banner__hint">
                Tendrás icono y se abrirá a pantalla completa.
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
              onClick={install}
              disabled={!installReady}
            >
              {installReady ? 'Instalar' : 'Instalar (no listo)'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
