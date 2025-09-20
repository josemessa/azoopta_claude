import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "react-bootstrap";
import LogoNoname from "../assets/logo-white.png";
import Logo from "../assets/azoopta-white.png";
import huellas from "../assets/huellas3.webp";

// Componentes de términos
import TermsUsers from "../common/TermsUsers";
import TermsShelters from "../common/TermsShelters";
import azooptaLogo from "../assets/azoopta_con_logo.png";

const Footer = () => {
  const { t } = useTranslation();
  const [showUsers, setShowUsers] = useState(false);
  const [showShelters, setShowShelters] = useState(false);

  return (
    <footer
      className="bg-primary text-white pt-4 pb-3 mt-auto"
      style={{
        backgroundImage: `url(${huellas})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      <div className="container text-center text-md-start">
        <div className="row">
          {/* Logo + descripción */}
          <div className="col-md-4 mb-3 mb-md-0">
            <img src={Logo} alt="Azoopta Name" height="40" className="me-2" />
            <img src={LogoNoname} alt="Azoopta Logo" height="40" />
            <p className="small mt-2">
              {t("footer.description") ||
                "Conectando adoptantes con quienes más los necesitan."}
            </p>
          </div>

          {/* Enlaces útiles (abren modal) */}
          <div className="col-md-4 mb-3 mb-md-0">
            <h5>{t("footer.links") || "Enlaces"}</h5>
            <ul className="list-unstyled">
              <li>
                <button
                  type="button"
                  className="btn btn-link text-white text-decoration-none p-0"
                  onClick={() => setShowUsers(true)}
                >
                  {t("footer.terms_users") ||
                    "Condiciones de uso para Usuarios"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="btn btn-link text-white text-decoration-none p-0"
                  onClick={() => setShowShelters(true)}
                >
                  {t("footer.terms_shelters") ||
                    "Condiciones de uso para Protectoras"}
                </button>
              </li>
            </ul>
          </div>

          {/* Redes sociales */}
          <div className="col-md-4 text-center text-md-end">
            <h5>{t("footer.follow_us") || "Síguenos"}</h5>
            <div className="d-flex justify-content-center justify-content-md-end gap-3 mt-2">
              <a
                href="https://facebook.com"
                className="text-white"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-facebook fa-lg"></i>
              </a>
              <a
                href="https://twitter.com"
                className="text-white"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-twitter fa-lg"></i>
              </a>
              <a
                href="https://instagram.com"
                className="text-white"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-instagram fa-lg"></i>
              </a>
              <a
                href="https://linkedin.com"
                className="text-white"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fab fa-linkedin fa-lg"></i>
              </a>
            </div>
          </div>
        </div>

        <hr className="border-secondary my-3" />

        <div className="text-center small">
          © {new Date().getFullYear()} Azoopta.{" "}
          {t("footer.rights") || "Todos los derechos reservados."}
        </div>
      </div>

      {/* Modal Usuarios */}
      <Modal
        show={showUsers}
        onHide={() => setShowUsers(false)}
        size="lg"
        centered
        scrollable
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <img
              src={azooptaLogo}
              alt="Azoopta"
              style={{ height: "40px", width: "auto" }}
            />
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <TermsUsers orgName="Azoopta" lastUpdated="20/09/2025" showAccept={false} />
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setShowUsers(false)}
          >
            {t("common.close") || "Cerrar"}
          </button>
        </Modal.Footer>
      </Modal>

      {/* Modal Protectoras */}
      <Modal
        show={showShelters}
        onHide={() => setShowShelters(false)}
        size="lg"
        centered
        scrollable
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <img
              src={azooptaLogo}
              alt="Azoopta"
              style={{ height: "40px", width: "auto" }}
            />
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <TermsShelters orgName="Azoopta" lastUpdated="20/09/2025" showAccept={false} />
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setShowShelters(false)}
          >
            {t("common.close") || "Cerrar"}
          </button>
        </Modal.Footer>
      </Modal>
    </footer>
  );
};

export default Footer;
