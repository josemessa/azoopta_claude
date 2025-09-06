import { useDispatch } from "react-redux";
import { addToast, removeToast } from "../redux/slices/toastSlice";

/**
 * Hook para mostrar toasts globales.
 * Uso:
 *   const toast = useToast();
 *   toast("Guardado OK", "success", 3000);
 */
export const useToast = () => {
  const dispatch = useDispatch();

  return (message, variant = "info", timeout = 3000) => {
    // Crea el toast
    const action = addToast({ message, variant, timeout });
    const id = action.payload.id;

    // Lanza al store
    dispatch(action);

    // Auto-cierre opcional
    if (timeout > 0) {
      setTimeout(() => dispatch(removeToast(id)), timeout);
    }
  };
};
