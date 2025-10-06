import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import huellas from "../assets/huellas3.webp";
import logo from "../assets/azoopta_con_logo_light.png";
import Footer from "./Footer";

const ConfirmAccountPage = () => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const status = params.get("status");

  const [message, setMessage] = useState("");
  const [subMessage, setSubMessage] = useState("");
  const [variant, setVariant] = useState("info");

  useEffect(() => {
    switch (status) {
      case "success":
        setMessage("🎉 ¡Tu cuenta ha sido verificada con éxito!");
        setSubMessage("Ya puedes iniciar sesión en Azoopta y empezar a usar todas las funcionalidades.");
        setVariant("success");
        break;
      case "expired":
        setMessage("⚠️ Este enlace ha caducado");
        setSubMessage("Solicita un nuevo correo de confirmación desde la página de registro.");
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
            style={{ maxWidth: 480, width: "100%" }}
          >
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
                Iniciar sesión
              </button>
            )}

            {status === "expired" && (
              <button
                className="btn btn-outline-primary px-4"
                onClick={() => navigate("/register")}
              >
                Volver al registro
              </button>
            )}
          </div>

          {/* Logo escritorio */}
          <img
            src={logo}
            alt="Azoopta"
            className="d-none d-lg-block mt-4 auth-logo auth-logo--desktop img-fluid"
          />
          <Footer/>
        </section>
      </div>
    </>
  );
};

export default ConfirmAccountPage;
