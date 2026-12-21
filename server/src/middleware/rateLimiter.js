import rateLimit from "express-rate-limit";

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
  });

export const authLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Too many authentication attempts. Please try again in 15 minutes."
);

export const passwordResetLimiter = createLimiter(
  60 * 60 * 1000,
  5,
  "Too many password reset requests. Please try again in 1 hour."
);

export const apiLimiter = createLimiter(
  60 * 1000,
  100,
  "Too many requests. Please slow down."
);

export const uploadLimiter = createLimiter(
  60 * 1000,
  20,
  "Too many uploads. Please wait before uploading again."
);

// Public forms (contact, newsletter, M&E) — each one sends email and writes
// rows, so cap them tightly per IP to stop spam floods / inbox bombing.
export const formLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Too many submissions from this network. Please try again in a few minutes."
);

// Public view/download counters — cheap, but shouldn't be inflatable by a script.
export const counterLimiter = createLimiter(
  60 * 1000,
  30,
  "Too many requests. Please slow down."
);

// Separate budget for the email-code step so a few typos at the password
// step don't lock someone out of entering their code (codes also self-destruct
// after 5 wrong guesses — see userRepository.recordFailedMfaAttempt).
export const otpLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Too many verification attempts. Please try again in 15 minutes."
);
