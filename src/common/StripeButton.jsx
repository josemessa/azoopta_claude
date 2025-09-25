import { loadStripe } from "@stripe/stripe-js";
import stripeLogo from "../assets/Stripe.png"; // tu logo

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const StripeButton = ({ shelter }) => {
  const handleDonate = async () => {
    const stripe = await stripePromise;

    const res = await fetch(`${import.meta.env.VITE_API_URL}/donations/stripe-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shelter_id: shelter._id,
        amount: 500, // céntimos → 5€ (puedes hacerlo dinámico)
        currency: "eur",
      }),
    });

    const session = await res.json();
    await stripe.redirectToCheckout({ sessionId: session.id });
  };

  return (
    <button
      onClick={handleDonate}
      className="btn btn-light w-100 d-flex align-items-center justify-content-center gap-2 shadow-sm p-0"
      style={{ minHeight: "45px", backgroundColor: "#665bff"}} // asegura que el botón tenga la altura adecuada
    >
      <span className="fw-bold text-dark">Donar con </span>
      <img
        src={stripeLogo}
        alt="Stripe"
        style={{ maxHeight: "30px", objectFit: "contain" }}
      />
    </button>
  );
};

export default StripeButton;
