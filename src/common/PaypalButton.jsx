import { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import paypal from "../assets/paypal.png";

const PaypalButton = ({ shelter }) => {
  const [show, setShow] = useState(false);
  const [amount, setAmount] = useState("5.00"); // valor por defecto

  useEffect(() => {
    if (!show || !window.paypal) return;

    // Eliminamos render previo si existe
    const container = document.getElementById("paypal-donate-container");
    if (container) container.innerHTML = "";

    window.paypal
      .Buttons({
        style: {
          layout: "vertical",
          color: "gold",
          shape: "rect",
          label: "donate",
        },
        createOrder: (data, actions) => {
          return actions.order.create({
            purchase_units: [
              {
                description: `Donación a ${shelter.name}`,
                amount: {
                  currency_code: "EUR",
                  value: amount || "1.00", // usar el input
                },
              },
            ],
          });
        },
        onApprove: async (data, actions) => {
          const details = await actions.order.capture();

          // 🔹 Llamar a tu backend para registrar
          await fetch(`/api/donations/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              shelter_id: shelter._id,
              orderID: data.orderID,
              payer: details.payer.email_address,
              amount: details.purchase_units[0].amount.value,
              currency: details.purchase_units[0].amount.currency_code,
            }),
          });

          alert("✅ ¡Gracias por tu donación!");
          setShow(false);
        },
        onError: (err) => {
          console.error("PayPal error", err);
          alert("❌ Hubo un error al procesar la donación.");
        },
      })
      .render("#paypal-donate-container");
  }, [show, amount, shelter]);

  return (
    <>
      {/* Botón para abrir modal */}
      <Button
        variant="warning"
        style={{ minHeight: "45px" }}
        onClick={() => setShow(true)}
      >
        Donar con{" "}
        <img
          src={paypal}
          alt="PayPal"
          style={{ maxHeight: "30px", objectFit: "contain", marginLeft: 8 }}
        />
      </Button>

      {/* Modal */}
      <Modal show={show} onHide={() => setShow(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Haz tu donación</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3" controlId="donationAmount">
            <Form.Label>Cuanto deseas donar? (€)</Form.Label>
            <Form.Control
              type="number"
              min="1"
              step="0.50"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Form.Group>

          <div id="paypal-donate-container" />
        </Modal.Body>
      </Modal>
    </>
  );
};

export default PaypalButton;
