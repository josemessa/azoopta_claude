import React, { useEffect, useState, useRef } from "react";
import { Card, Spinner, Alert, Button, Form, InputGroup } from "react-bootstrap";

const ChatBox = ({ requestId, applicantId, applicantName, petName, fetchJSON, API, onClose }) => {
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

    // cargar mensajes
    useEffect(() => {
        let abort = false;
        (async () => {
            try {
                setLoading(true);
                setError("");
                const data = await fetchJSON(`${API}/adoptions/requests/${requestId}/messages`);
                if (!abort) {
                    setMessages(data?.data || []);
                }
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

    // scroll automático al último mensaje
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
        <Card className="h-100 d-flex flex-column">
            <Card.Header className="d-flex justify-content-between align-items-center">
                <div>
                    <strong>Chat con {applicantName || "Solicitante"}</strong>
                    {petName && <div className="small text-muted">🐾 {petName}</div>}
                    {applicantId && <div className="small text-muted">ID: {applicantId}</div>}
                </div>
                <Button size="sm" variant="outline-secondary" onClick={onClose}>
                    ✖
                </Button>
            </Card.Header>

            <Card.Body style={{ flex: 1, overflowY: "auto", maxHeight: "60vh" }}>
                {loading ? (
                    <div className="text-center py-4">
                        <Spinner animation="border" />
                    </div>
                ) : error ? (
                    <Alert variant="danger">{error}</Alert>
                ) : messages.length === 0 ? (
                    <div className="text-muted text-center">No hay mensajes aún</div>
                ) : (
                    messages.map((m) => (
                        <div
                            key={m._id}
                            className={`mb-2 d-flex ${m.author === "shelter" ? "justify-content-end" : "justify-content-start"
                                }`}
                        >
                            <div
                                className={`p-2 rounded ${m.author === "shelter" ? "bg-primary text-white" : "bg-light"
                                    }`}
                                style={{ maxWidth: "70%" }}
                            >
                                <div>{m.text}</div>
                                <div className="small text-muted text-end">{fmtDate(m.createdAt)}</div>
                            </div>
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </Card.Body>

            <Card.Footer>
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
