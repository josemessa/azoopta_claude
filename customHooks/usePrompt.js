import { useContext, useEffect } from "react";
import { UNSAFE_NavigationContext as NavigationContext } from "react-router-dom";

export function usePrompt(message, when) {
  const navigator = useContext(NavigationContext)?.navigator;

  useEffect(() => {
    if (!when || !navigator?.block) return;

    const unblock = navigator.block((tx) => {
      const autoUnblock = () => {
        unblock();
        tx.retry();
      };

      if (window.confirm(message)) {
        autoUnblock();
      }
    });

    return () => unblock();
  }, [when, message, navigator]);
}
