// Feature flags for parts of the design whose backend isn't live yet.
// Hidden instead of shown-but-broken: store reviewers reject non-working buttons.
export const FEATURES = {
  phoneLogin: false,     // 67 Phone sign-in + 08 OTP — needs an SMS provider
  socialLogin: false,    // Google / Apple buttons on 06 — needs OAuth setup (Apple requires Sign in with Apple if Google is offered)
  passwordReset: false,  // 09/10 — needs an email provider
};

export const LEGAL_BASE = import.meta.env.VITE_API_URL || "";
