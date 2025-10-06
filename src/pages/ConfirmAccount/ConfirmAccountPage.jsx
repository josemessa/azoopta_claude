import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import huellas from "../../assets/huellas3.webp";
import logo from "../../assets/azoopta_con_logo_light.png";

const ConfirmAccountPage = () => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const status = params.get("status");
  const [message, setMessage] = useState("");
  const [subMessage, setSubMessage] = useState("");
  const [variant, setVariant] = useState("info");
  const [showResendForm, setShowResendForm] = useState(false);
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔍 Detecta si la ruta es para "user" o "entity"
  const isUser = location.pathname.includes("/user/");
  const resendEndpoint = `${import.meta.env.VITE_API_URL}/${isUser ? "user" : "entity"}/resend-verification`;

  useEffect(() => {
    switch (status) {
      case "success":
        setMessage("🎉 ¡Tu cuenta ha sido verificada con éxito!");
        setSubMessage("Ya puedes iniciar sesión en Azoopta y empezar a usar todas las funcionalidades.");
        setVariant("success");
        break;
      case "expired":
        setMessage("⚠️ Este enlace ha caducado");
        setSubMessage("Puedes solicitar un nuevo correo de confirmación para activar tu cuenta.");
        setVariant("warning");
        break;
      case "error":
        setMessage("❌ Ocurrió un error al confirmar tu cuenta");
        setSubMessage("Intenta nuevamente más tarde o contacta con soporte.");
        setVariant("danger");
        break;
      default:
        setMessage("⏳ Verificando tu cuenta...");
        setSubMessage("Por favor, espera unos segundos.");
        setVariant("info");
        break;
    }
  }, [status]);

  // Redirigir tras éxito
  useEffect(() => {
    if (status === "success") {
      const timer = setTimeout(() => {
        navigate("/", {
          state: { openAuthModal: true, authTab: "login" },
          replace: true,
        });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [status, navigate]);

  // Envío del reenvío
  const handleResend = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!email.trim()) {
      setFeedback({ type: "danger", text: "Por favor, introduce un email válido." });
      return;
    }

    setIsSubmitting(true);
    try {
      const resp = await fetch(resendEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await resp.json();
      if (resp.ok) {
        setFeedback({ type: "success", text: "✅ " + data.message });
        setEmail("");
      } else {
        setFeedback({ type: "warning", text: "⚠️ " + data.message });
      }
    } catch (err) {
      setFeedback({ type: "danger", text: "❌ Error de conexión. Intenta de nuevo." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <style jsx="true">{`
        .auth-bg {
          min-height: 100vh;
          width: 100%;
          background-color: var(--bs-primary);
          background-image: url('${huellas}');
          background-repeat: no-repeat;
          background-position: center;
          background-size: cover;
          position: relative;
        }
        .auth-bg::before {
          content: "";
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.05);
          pointer-events: none;
        }
        .auth-logo {
          display: block;
          filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.2));
        }
        .auth-logo--mobile {
          max-height: 80px;
        }
        .auth-logo--desktop {
          max-height: 160px;
        }
      `}</style>

      <div className="auth-bg d-flex justify-content-center align-items-center">
        <section className="w-100 d-flex flex-column align-items-center justify-content-center text-center px-3">
          {/* Logo móvil */}
          <img
            src={logo}
            alt="Azoopta"
            className="d-lg-none mb-4 auth-logo auth-logo--mobile img-fluid"
          />

          <div
            className={`card shadow-sm rounded-4 p-4 border-0 bg-white text-${variant}`}
            style={{ maxWidth: 480, width: "100%", minHeight: 250 }}
          >
            {/* ======================= ESTADO NORMAL ======================= */}
            {!showResendForm ? (
              <>
                <h3 className="fw-bold mb-3">{message}</h3>
                <p className="text-muted mb-4">{subMessage}</p>

                {status === "success" && (
                  <button
                    className="btn btn-warning px-4"
                    onClick={() =>
                      navigate("/", {
                        state: { openAuthModal: true, authTab: "login" },
                        replace: true,
                      })
                    }
                  >
                    Ir a inicio
                  </button>
                )}

                {status === "expired" && (
                  <div>
                    <button
                      className="btn btn-warning px-4"
                      onClick={() => setShowResendForm(true)}
                    >
                      Reenviar correo de confirmación
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* ======================= FORMULARIO DE REENVÍO ======================= */
              <form onSubmit={handleResend}>
                <h4 className="fw-bold mb-3 text-dark">
                  🔁 Reenviar correo de confirmación
                </h4>
                <p className="text-muted mb-4">
                  Introduce el correo con el que te registraste.
                </p>

                <div className="mb-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-control text-center"
                    placeholder="tuemail@ejemplo.com"
                    required
                  />
                </div>

                {feedback && (
                  <div
                    className={`alert alert-${feedback.type} py-2`}
                    style={{ fontSize: 14 }}
                  >
                    {feedback.text}
                  </div>
                )}

                <div className="d-flex justify-content-center gap-2 mt-3">
                  <button
                    type="submit"
                    className="btn btn-warning px-4"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Enviando..." : "Enviar"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4"
                    onClick={() => {
                      setShowResendForm(false);
                      setFeedback(null);
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Logo escritorio */}
          <img
            src={logo}
            alt="Azoopta"
            className="d-none d-lg-block mt-4 auth-logo auth-logo--desktop img-fluid"
          />
          <footer className="text-center mt-3 text-white small">
            © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
          </footer>
        </section>
      </div>
    </>
  );
};

export default ConfirmAccountPage;
