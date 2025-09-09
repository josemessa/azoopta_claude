import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LogoNoname from "../src/assets/logo-white.png";
import Logo from "../src/assets/azoopta-white.png";
import huellas from "../src/assets/huellas3.webp"

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-primary text-white pt-4 pb-3 mt-auto"
    style={{
        backgroundImage: `url(${huellas})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "cover"
      }}>
      <div className="container text-center text-md-start">
        <div className="row">
          {/* Logo + descripción */}
          <div className="col-md-4 mb-3 mb-md-0">           
            <img src={Logo} alt="Azoopta Name" height="40" />
            <img src={LogoNoname} alt="Azoopta Logo" height="40" />                    
            <p className="small">
              {t("footer.description") || "Conectando adoptantes con quienes más los necesitan."}
            </p>
          </div>

          {/* Enlaces útiles */}
          {/* <div className="col-md-4 mb-3 mb-md-0">
            <h5>{t("footer.links") || "Enlaces"}</h5>
            <ul className="list-unstyled">
              <li>
                <Link to="/privacy" className="text-white text-decoration-none">
                  {t("footer.privacy") || "Política de Privacidad"}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-white text-decoration-none">
                  {t("footer.terms") || "Términos y Condiciones"}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-white text-decoration-none">
                  {t("footer.contact") || "Contacto"}
                </Link>
              </li>
            </ul>
          </div> */}

          {/* Redes sociales */}
          <div className="col-md-4 text-center text-md-end">
            <h5>{t("footer.follow_us") || "Síguenos"}</h5>
            <div className="d-flex justify-content-center justify-content-md-end gap-3 mt-2">
              <a href="https://facebook.com" className="text-white" target="_blank" rel="noreferrer">
                <i className="fab fa-facebook fa-lg"></i>
              </a>
              <a href="https://twitter.com" className="text-white" target="_blank" rel="noreferrer">
                <i className="fab fa-twitter fa-lg"></i>
              </a>
              <a href="https://instagram.com" className="text-white" target="_blank" rel="noreferrer">
                <i className="fab fa-instagram fa-lg"></i>
              </a>
              <a href="https://linkedin.com" className="text-white" target="_blank" rel="noreferrer">
                <i className="fab fa-linkedin fa-lg"></i>
              </a>
            </div>
          </div>
        </div>

        <hr className="border-secondary my-3" />

        <div className="text-center small">
          © {new Date().getFullYear()} Azoopta. {t("footer.rights") || "Todos los derechos reservados."}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
