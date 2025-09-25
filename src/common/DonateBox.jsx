import { useEffect, useState } from "react";
import PaypalButton from "./PaypalButton"; // PayPal
import StripeButton from "./StripeButton"; // lo crearás aparte
import stripe from "../assets/Stripe.png"
import paypal from "../assets/paypal.png"


const DonateBox = ({ shelter }) => {
 const donationMessages = [
  "Tu donación hoy es la mantita que mañana abrigará a un peludo 🐕🐈.",
  "Un clic tuyo = un hogar más cerca para ellos 🏡🐾.",
  "Los superhéroes no llevan capa, llevan corazón 💚. ¿Te apuntas?",
  "Un café menos ☕ = un saco de pienso más 🐾.",
  "No podemos prometerte lametones eternos… aunque puede que sí 🐶💖.",
  "Haz magia: convierte tu don en pienso, vacunas y segundas oportunidades ✨.",
  "Ellos no pueden pedir ayuda en Amazon… pero tú sí puedes donar ❤️.",
  "Un pequeño gesto tuyo es un gran salto para ellos 🚀🐾.",
  "Cada euro es una esperanza con cuatro patas 🐕🐾.",
  "Regálales lo que más necesitan: una oportunidad 💌.",
  "El amor no se compra, pero la comida y las medicinas sí… 💊🍲.",
  "Ellos ponen amor y huellas, tú pones la ayuda 💖.",
];


  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % donationMessages.length);
    }, 10000); // 🔁 cada 10s
    return () => clearInterval(interval);
  }, [donationMessages.length]);

  return (
    <div className="card border-0 shadow-sm  rounded h-100 text-center d-flex flex-column justify-content-center p-0">
      <div className="card-body">
        <p className="h5 text-dark mb-3">{donationMessages[messageIndex]}</p>

        {/* Botones de donación */}
        <div className="d-flex flex-column gap-2">
          {shelter && <PaypalButton shelter={shelter} />}
          {shelter && <StripeButton shelter={shelter} />}
        </div>
      </div>
    </div>
  );
};

export default DonateBox;
