import { rateLimit } from 'express-rate-limit';

export const joinInvitationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many invitation code attempts. Please wait 15 minutes and try again.',
  },
});
