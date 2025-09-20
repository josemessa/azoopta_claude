import React, { useMemo, useState } from "react";

/**
 * Condiciones de Uso – Personas Usuarias
 *
 * Props:
 * - title?: string                         // Título a mostrar
 * - orgName?: string                       // Nombre de tu plataforma
 * - lastUpdated?: string                   // Fecha dd/mm/yyyy
 * - onAccept?: () => void                  // Callback al pulsar "Aceptar y continuar"
 * - showAccept?: boolean                   // Mostrar checkbox y botón (por defecto: false)
 */
export default function TermsUsers({
  title = "Condiciones de Uso para Personas Usuarias",
  orgName = "Azoopta",
  lastUpdated = "20/09/2025",
  onAccept,
  showAccept = false,
}) {
  const [accepted, setAccepted] = useState(false);

  const sections = useMemo(
    () => [
      {
        id: "objeto",
        title: "1. Objeto",
        content: (
          <p>
            Estas Condiciones regulan el acceso y uso de {orgName} por parte de personas usuarias
            para consultar animales en adopción, enviar solicitudes y comunicarse con entidades
            protectoras registradas.
          </p>
        ),
      },
      {
        id: "cuenta",
        title: "2. Registro y cuenta",
        content: (
          <ul>
            <li>Debes proporcionar datos veraces y mantenerlos actualizados.</li>
            <li>Eres responsable de la confidencialidad de tus credenciales y de toda actividad realizada desde tu cuenta.</li>
            <li>
              Notifícanos sin demora ante cualquier uso no autorizado o incidente de seguridad que afecte a tu cuenta.
            </li>
          </ul>
        ),
      },
      {
        id: "uso-adecuado",
        title: "3. Uso adecuado de la plataforma",
        content: (
          <ul>
            <li>Utiliza {orgName} exclusivamente para fines relacionados con la adopción y el bienestar animal.</li>
            <li>Queda prohibido el spam, el acoso, suplantaciones de identidad y cualquier uso fraudulento o abusivo.</li>
            <li>No está permitido manipular valoraciones, informes o métricas de la plataforma.</li>
          </ul>
        ),
      },
      {
        id: "contenido",
        title: "4. Contenido del usuario",
        content: (
          <>
            <p>
              Al publicar o enviar información (mensajes, formularios, imágenes o comentarios), declaras
              que posees los derechos necesarios y que tu contenido no infringe la ley ni derechos de terceros.
            </p>
            <p>
              Concedes a {orgName} una licencia no exclusiva para alojar y mostrar ese contenido con fines
              operativos y promocionales del servicio, siempre mencionándote como autor/a cuando corresponda.
            </p>
          </>
        ),
      },
      {
        id: "adopcion",
        title: "5. Proceso de adopción y relación con protector@s",
        content: (
          <ul>
            <li>
              {orgName} actúa como intermediaria tecnológica entre personas usuarias y entidades
              protectoras. La decisión final sobre adopciones corresponde exclusivamente a cada protectora.
            </li>
            <li>
              Debes aportar información veraz en los formularios y durante las entrevistas o visitas
              que puedan requerirse.
            </li>
            <li>
              Cualquier acuerdo (contrato, condiciones específicas, tasas) se establece entre tú y la
              protectora correspondiente.
            </li>
          </ul>
        ),
      },
      {
        id: "mensajeria",
        title: "6. Mensajería y comunicación",
        content: (
          <ul>
            <li>
              La mensajería se destina únicamente a resolver dudas y coordinar procesos de adopción.
            </li>
            <li>
              Evita enviar datos sensibles innecesarios por canales no cifrados. Revisa siempre lo que compartes.
            </li>
          </ul>
        ),
      },
      {
        id: "pagos",
        title: "7. Pagos y donaciones (si aplica)",
        content: (
          <p>
            Si {orgName} o las entidades ofrecen donaciones, tasas o pagos, estos podrán gestionarse a través
            de pasarelas externas. Las condiciones, comisiones y políticas de dichas pasarelas se aplicarán en
            cada caso. Conserva tus justificantes.
          </p>
        ),
      },
      {
        id: "privacidad",
        title: "8. Privacidad y protección de datos (RGPD)",
        content: (
          <>
            <p>
              {orgName} cumple con la normativa vigente de protección de datos (RGPD). Consultar la
              <strong> Política de Privacidad</strong> para conocer las bases legales, finalidades y derechos.
            </p>
            <ul>
              <li>
                Los datos que facilites se utilizarán para gestionar tu cuenta y, en su caso, tu proceso de adopción.
              </li>
              <li>
                Compartiremos con la protectora únicamente la información necesaria para tramitar tu solicitud, y
                nunca se cederán datos a terceros sin base legal o tu consentimiento expreso.
              </li>
              <li>
                Puedes ejercer derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad a
                través de los canales indicados en la Política de Privacidad.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "seguridad",
        title: "9. Seguridad",
        content: (
          <ul>
            <li>Mantenemos medidas técnicas y organizativas razonables para proteger la plataforma.</li>
            <li>
              Aunque trabajamos para garantizar disponibilidad y seguridad, no podemos asegurar un servicio libre
              de errores o interrupciones.
            </li>
          </ul>
        ),
      },
      {
        id: "responsabilidad",
        title: "10. Responsabilidad y limitaciones",
        content: (
          <ul>
            <li>
              {orgName} no se responsabiliza de la veracidad del contenido aportado por terceras partes (protectoras o usuarios).
            </li>
            <li>
              {orgName} no interviene en la decisión final de adopción ni en los acuerdos específicos entre las partes.
            </li>
            <li>
              En la medida permitida por la ley, {orgName} no será responsable de daños indirectos o lucro cesante derivados del uso del servicio.
            </li>
          </ul>
        ),
      },
      {
        id: "suspension",
        title: "11. Suspensión y cancelación",
        content: (
          <p>
            Podremos suspender o cancelar tu cuenta ante incumplimientos graves o reiterados de estas Condiciones,
            avisándote cuando sea posible y proporcionándote motivos, salvo requerimiento legal en contrario.
          </p>
        ),
      },
      {
        id: "cambios",
        title: "12. Modificaciones",
        content: (
          <p>
            Estas Condiciones podrán actualizarse. Los cambios relevantes serán comunicados con antelación razonable
            por los medios habituales (correo, avisos en la app, etc.).
          </p>
        ),
      },
      {
        id: "ley",
        title: "13. Legislación aplicable y jurisdicción",
        content: (
          <p>
            Estas Condiciones se rigen por la legislación española. En caso de conflicto, las partes se someterán a los
            tribunales competentes del domicilio de {orgName}.
          </p>
        ),
      },
      {
        id: "contacto",
        title: "14. Contacto",
        content: (
          <p>
            Para consultas sobre estas Condiciones o sobre privacidad, utiliza los canales de soporte disponibles en {orgName}.
          </p>
        ),
      },
    ],
    [orgName]
  );

  return (
    <main className="container my-4" role="main" aria-labelledby="terms-users-title">
      <header className="mb-4">
        <h1 id="terms-users-title" className="h2 mb-2">
          {title}
        </h1>
        <p className="text-muted mb-0">
          {orgName} · Última actualización: <time dateTime="2025-09-20">{lastUpdated}</time>
        </p>
      </header>

      {/* Índice */}
      <nav className="mb-4" aria-label="Índice de contenidos">
        <div className="card">
          <div className="card-body py-3">
            <h2 className="h6 mb-3">Índice</h2>
            <ul className="list-unstyled mb-0">
              {sections.map((s) => (
                <li key={s.id} className="mb-1">
                  <a className="link-primary text-decoration-none" href={`#${s.id}`}>
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>

      {/* Intro */}
      <section className="mb-3">
        <p className="mb-0">
          La aceptación de estas Condiciones es obligatoria para poder usar los servicios de {orgName}.
          Si no estás de acuerdo, por favor, no utilices la plataforma.
        </p>
      </section>

      {/* Cuerpo */}
      <article className="mb-4">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="mb-4">
            <h3 className="h5">{s.title}</h3>
            {s.content}
            <div className="mt-3 border-bottom" />
          </section>
        ))}
      </article>

      {/* Aceptación (opcional) */}
      {showAccept && (
        <form
          className="border rounded p-3 bg-light"
          onSubmit={(e) => {
            e.preventDefault();
            if (accepted && typeof onAccept === "function") onAccept();
          }}
        >
          <div className="form-check mb-3">
            <input
              id="acceptTermsUsers"
              type="checkbox"
              className="form-check-input"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              aria-describedby="acceptHelpUsers"
            />
            <label className="form-check-label" htmlFor="acceptTermsUsers">
              He leído y acepto las Condiciones de Uso para Personas Usuarias.
            </label>
            <div id="acceptHelpUsers" className="form-text">
              Marca esta casilla para continuar con el registro o uso de {orgName}.
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={!accepted}
            aria-disabled={!accepted}
          >
            Aceptar y continuar
          </button>
        </form>
      )}
    </main>
  );
}
