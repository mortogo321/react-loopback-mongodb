import { createHash, randomBytes } from 'node:crypto';
import { inject } from '@loopback/core';
import { DefaultCrudRepository, juggler } from '@loopback/repository';
import type { Request, Response } from '@loopback/rest';
import { Session } from './session.model';

const COOKIE = 'session';
const DAYS = 7;

/** The token from the cookie is only known to the browser. The database has its hash. */
function sessionId(request: Request) {
  const token = /(?:^|; )session=([\w-]+)/.exec(request.headers.cookie ?? '')?.[1];
  return token && hash(token);
}

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

const cookieOptions = (request: Request) =>
  ({ httpOnly: true, sameSite: 'strict', secure: request.secure }) as const;

export class SessionRepository extends DefaultCrudRepository<Session, string> {
  constructor(@inject('datasources.mongodb') database: juggler.DataSource) {
    super(Session, database);
  }

  async start(userId: string, response: Response) {
    const token = randomBytes(32).toString('base64url');
    const maxAge = DAYS * 24 * 60 * 60 * 1000;
    await this.create({ id: hash(token), userId, expiresAt: new Date(Date.now() + maxAge) });
    response.cookie(COOKIE, token, { ...cookieOptions(response.req), maxAge });
  }

  async current(request: Request) {
    const id = sessionId(request);
    // MongoDB can take a minute to delete a session that has ended
    return id ? this.findOne({ where: { id, expiresAt: { gt: new Date() } } }) : null;
  }

  async end(response: Response) {
    const id = sessionId(response.req);
    if (id) {
      await this.deleteAll({ id });
    }
    response.clearCookie(COOKIE, cookieOptions(response.req));
  }
}
