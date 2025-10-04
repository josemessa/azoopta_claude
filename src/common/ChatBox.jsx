import React, { useEffect, useState, useRef } from "react";
import { Card, Spinner, Alert, Button, Form, InputGroup } from "react-bootstrap";

/**
 * Props:
 * - requestId (string)             -> id de la solicitud
 * - applicantId (string)           -> id del solicitante (opcional, solo para cabecera)
 * - applicantName (string)         -> nombre del solicitante (para cabecera)
 * - shelterName (string)           -> nombre del refugio (para cabecera)
 * - petName (string)               -> nombre de la mascota (para cabecera)
 * - currentActor ("shelter"|"applicant") -> QUIÉN es el usuario logueado en esta vista
 * - fetchJSON (fn)                 -> helper para fetch con token
 * - API (string)                   -> base URL API
 * - onClose (fn)                   -> cerrar modal
 *
 * NOTA: Alineación y colores:
 *   - Mensajes del currentActor  -> derecha, fondo primary con opacidad baja.
 *   - Mensajes del otro actor    -> izquierda, fondo warning con opacidad baja.
 */

const ChatBox = ({
  requestId,
  applicantId,
  applicantName,
  shelterName,
  petName,
  currentActor = "shelter",
  fetchJSON,
  API,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const bottomRef = useRef(null);

  const fmtDate = (d) => {
    if (!d) return "-";
    try {
      return new Date(d).toLocaleString();
    } catch {
      return "-";
    }
  };

  // Cargar mensajes
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchJSON(`${API}/adoptions/requests/${requestId}/messages`);
        if (!abort) setMessages(data?.data || []);
      } catch (e) {
        if (!abort) setError("No se pudo cargar el chat");
      } finally {
        if (!abort) setLoading(false);
      }
    })();
    return () => {
      abort = true;
    };
  }, [requestId, fetchJSON, API]);

  // Scroll automático al último mensaje
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim()) return;
    try {
      const data = await fetchJSON(`${API}/adoptions/requests/${requestId}/messages`, {
        method: "POST",
        body: { text },
      });
      if (data?.data) {
        setMessages((prev) => [...prev, data.data]);
        setText("");
      }
    } catch (e) {
      setError("No se pudo enviar el mensaje");
    }
  };

  return (
    <Card className="h-100 d-flex flex-column chatbox-card">
      {/* --- Estilos responsivos --- */}
      <style>{`
        .chatbox-body {
          flex: 1;
          overflow-y: auto;
          max-height: 60vh;
        }

        @media (max-width: 768px) {
          .chatbox-card {
            height: 100vh;
            display: flex;
            flex-direction: column;
            border-radius: 0;
          }

          .chatbox-body {
            flex: 1;
            overflow-y: auto;
            padding-bottom: 70px; /* espacio para el footer fijo */
          }

          .chatbox-footer {
            position: fixed;
            bottom: 0;
            left: 0;
            width: 100%;
            background: white;
            border-top: 1px solid #ddd;
            padding: 8px;
            z-index: 10;
          }
        }
      `}</style>

      {/* --- Cabecera --- */}
      <Card.Header className="d-flex justify-content-between align-items-center">
        <div>
          <strong>
            💬 Conversación con{" "}
            {currentActor === "applicant" ? shelterName : applicantName}
          </strong>
          {petName && <div className="small text-muted">🐾 {petName}</div>}
          {applicantId && (
            <div className="small text-muted">ID: {applicantId}</div>
          )}
        </div>
        <Button size="sm" variant="outline-secondary" onClick={onClose}>
          ✖
        </Button>
      </Card.Header>

      {/* --- Cuerpo del chat --- */}
      <Card.Body className="chatbox-body">
        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" />
          </div>
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : messages.length === 0 ? (
          <div className="text-muted text-center">No hay mensajes aún</div>
        ) : (
          messages.map((m) => {
            const isMine = m.author === currentActor;
            const bubbleStyle = {
              maxWidth: "75%",
              padding: "10px 12px",
              borderRadius: 14,
              backgroundColor: isMine
                ? "rgba(13,110,253,0.18)" // primary
                : "rgba(255,193,7,0.22)", // warning
              color: "#000",
              borderTopLeftRadius: isMine ? 14 : 4,
              borderTopRightRadius: isMine ? 4 : 14,
              borderBottomLeftRadius: 14,
              borderBottomRightRadius: 14,
            };
            return (
              <div
                key={m._id}
                className={`mb-2 d-flex ${
                  isMine ? "justify-content-end" : "justify-content-start"
                }`}
              >
                <div style={bubbleStyle}>
                  <div
                    style={{
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {m.text}
                  </div>
                  <div className="small text-muted text-end mt-1">
                    {fmtDate(m.createdAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </Card.Body>

      {/* --- Input de mensaje --- */}
      <Card.Footer className="chatbox-footer">
        <InputGroup>
          <Form.Control
            placeholder="Escribe un mensaje..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <Button onClick={sendMessage} disabled={!text.trim()}>
            Enviar
          </Button>
        </InputGroup>
      </Card.Footer>
    </Card>
  );
};

export default ChatBox;

