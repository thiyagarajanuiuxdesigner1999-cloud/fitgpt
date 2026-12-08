import { useEffect, useState } from "react";

// Tiny hash router: works on the web, in Capacitor apps and with static hosting.
const current = () => window.location.hash.replace(/^#/, "") || "/";

export function navigate(path, { replace = false } = {}) {
  if (replace) {
    window.history.replaceState(null, "", `#${path}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = path;
  }
}

export function useRoute() {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const onChange = () => setRoute(current());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export const goBack = (fallback = "/intro") =>
  window.history.length > 1 ? window.history.back() : navigate(fallback, { replace: true });
