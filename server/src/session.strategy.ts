import type { AuthenticationStrategy } from '@loopback/authentication';
import { repository } from '@loopback/repository';
import { HttpErrors, type Request } from '@loopback/rest';
import { securityId, type UserProfile } from '@loopback/security';
import { SessionRepository } from './session.repository';

/** Finds the user of a request with the session cookie */
export class SessionStrategy implements AuthenticationStrategy {
  readonly name = 'session';

  constructor(@repository(SessionRepository) private readonly sessions: SessionRepository) {}

  async authenticate(request: Request): Promise<UserProfile> {
    const session = await this.sessions.current(request);
    if (!session) {
      throw new HttpErrors.Unauthorized('Please log in');
    }
    return { [securityId]: session.userId };
  }
}
