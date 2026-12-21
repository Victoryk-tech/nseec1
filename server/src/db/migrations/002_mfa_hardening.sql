-- Email OTP hardening: count wrong guesses (code is burned after 5) and
-- remember when the code was sent (throttles resend requests).
alter table users
  add column if not exists mfa_attempts integer not null default 0,
  add column if not exists mfa_code_sent_at timestamptz;
