import { HttpErrors, toInterceptor } from '@loopback/rest';
import { rateLimit } from 'express-rate-limit';

/** For signing up and logging in: 10 times per minute from one address */
export const limitLogins = toInterceptor(
  rateLimit({
    windowMs: 60_000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) =>
      next(new HttpErrors.TooManyRequests('Too many tries. Please wait a minute.')),
  }),
);
