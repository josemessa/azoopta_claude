import React, { useMemo, useState } from "react";


export default function TermsShelters({
  title = "Condiciones de Uso para Protectoras",
  orgName = "Tu Plataforma",
  lastUpdated = "20/09/2025",
  onAccept,
  showAccept = true,
}) {
  const [accepted, setAccepted] = useState(false);

  const sections = useMemo(
    () => [
      { id: "objeto", title: "1. Objeto", content: (
        <p>
          La plataforma permite a las protectoras publicar animales en adopción,
          gestionar su información, recibir solicitudes y comunicarse con adoptantes
          potenciales.
        </p>
      )},
      { id: "registro", title: "2. Registro", content: (
        <p>
          La protectora garantiza que los datos proporcionados al registrarse son veraces
          y se compromete a mantenerlos actualizados. Solo podrán registrarse entidades
          legalmente constituidas o colectivos con actividad comprobada en bienestar animal.
        </p>
      )},
      { id: "uso", title: "3. Uso de la plataforma", content: (
        <p>
          El uso debe estar orientado exclusivamente a la promoción de adopciones y el bienestar
          animal. No se permite la publicación de contenido comercial no relacionado ni el uso
          fraudulento o abusivo de la plataforma.
        </p>
      )},
      { id: "contenido", title: "4. Contenido publicado", content: (
        <p>
          La protectora declara que posee los derechos necesarios sobre textos, imágenes y datos
          publicados. La plataforma podrá usar dicho contenido con fines promocionales, siempre
          mencionando a la protectora.
        </p>
      )},
      { id: "planes", title: "5. Planes y precios", content: (
        <p>
          Existen planes gratuitos y de pago. El uso de funcionalidades premium requerirá el pago
          correspondiente según la tarifa vigente. La falta de pago supondrá el paso automático al
          plan gratuito.
        </p>
      )},
      { id: "cancelacion", title: "6. Cancelación", content: (
        <p>
          La protectora puede solicitar su baja en cualquier momento. La plataforma se reserva el
          derecho de suspender cuentas que incumplan estas condiciones o hagan uso indebido del
          servicio.
        </p>
      )},
      { id: "responsabilidad", title: "7. Responsabilidad", content: (
        <p>
          La plataforma actúa como intermediaria entre la protectora y los usuarios. No se
          responsabiliza por la veracidad de los datos publicados por terceros ni por las
          interacciones entre usuarios y protectoras.
        </p>
      )},
      { id: "datos", title: "8. Protección de datos", content: (
        <p>
          La plataforma cumple con la normativa vigente en materia de protección de datos (RGPD).
          La información de los adoptantes se utilizará exclusivamente para los fines del proceso
          de adopción y no será cedida sin consentimiento expreso.
        </p>
      )},
      { id: "modificaciones", title: "9. Modificaciones", content: (
        <p>
          Estas condiciones podrán actualizarse. Cualquier cambio relevante será comunicado a las
          entidades registradas con antelación razonable.
        </p>
      )},
      { id: "ley", title: "10. Legislación aplicable", content: (
        <p>
          Estas condiciones se rigen por la legislación española. En caso de conflicto, las partes
          se someterán a los tribunales competentes del domicilio de la plataforma.
        </p>
      )},
    ],
    []
  );

  return (
    <main className="container my-4" role="main" aria-labelledby="terms-title">
      <header className="mb-4">
        <h1 id="terms-title" className="h2 mb-2">{title}</h1>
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
              {sections.map(s => (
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

      {/* Cuerpo */}
      <article className="mb-4">
        <section className="mb-3">
          <p className="mb-0">
            Estas condiciones regulan el uso de la plataforma por parte de entidades registradas
            (protectora, refugio, asociación, etc.) para la gestión de animales en adopción e
            interacción con usuarios interesados. La aceptación de estas condiciones es obligatoria
            para poder utilizar los servicios ofrecidos.
          </p>
        </section>

        {sections.map(s => (
          <section key={s.id} id={s.id} className="mb-4">
            <h3 className="h5">{s.title}</h3>
            {s.content}
            <div className="mt-3 border-bottom" />
          </section>
        ))}
      </article>
    </main>
  );
}
