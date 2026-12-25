import { randomUUID } from 'node:crypto';
import { authenticate } from '@loopback/authentication';
import { inject, intercept } from '@loopback/core';
import { repository } from '@loopback/repository';
import {
  del,
  get,
  HttpErrors,
  post,
  type RequestBodyObject,
  type Response,
  RestBindings,
  requestBody,
  type SchemaObject,
} from '@loopback/rest';
import { SecurityBindings, securityId, type UserProfile } from '@loopback/security';
import { hashPassword, isPassword } from './passwords';
import { limitLogins } from './rate-limit';
import { SessionRepository } from './session.repository';
import { UserRepository } from './user.repository';

interface Login {
  username: string;
  password: string;
}

const json = (schema: SchemaObject) => ({ content: { 'application/json': { schema } } });

const loginBody = (rules: { username?: SchemaObject; password?: SchemaObject }) =>
  ({
    required: true,
    ...json({
      type: 'object',
      required: ['username', 'password'],
      additionalProperties: false,
      properties: {
        username: { type: 'string', maxLength: 200, ...rules.username },
        password: { type: 'string', maxLength: 200, format: 'password', ...rules.password },
      },
    }),
  }) satisfies RequestBodyObject;

const LOGGED_IN = {
  200: {
    description: 'The user who is logged in',
    ...json({ type: 'object', properties: { username: { type: 'string' } } }),
  },
};

// To compare with something if there is no such user. Otherwise the shorter time tells who has an
// account.
const nobody = hashPassword(randomUUID());

const isDuplicate = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 11000;

export class SessionController {
  constructor(
    @repository(UserRepository) private readonly users: UserRepository,
    @repository(SessionRepository) private readonly sessions: SessionRepository,
    @inject(RestBindings.Http.RESPONSE) private readonly response: Response,
  ) {}

  @authenticate.skip()
  @intercept(limitLogins)
  @post('/api/users', { summary: 'Creates a user, and logs in', responses: LOGGED_IN })
  async signUp(
    @requestBody(
      loginBody({ username: { pattern: '^[\\w.-]{3,30}$' }, password: { minLength: 8 } }),
    )
    { username, password }: Login,
  ) {
    const user = await this.users
      .create({ username: username.toLowerCase(), passwordHash: await hashPassword(password) })
      .catch((error: unknown) => {
        throw isDuplicate(error) ? new HttpErrors.Conflict('This username is taken') : error;
      });
    await this.sessions.start(user.id, this.response);
    return { username: user.username };
  }

  @authenticate.skip()
  @intercept(limitLogins)
  @post('/api/session', { summary: 'Logs in', responses: LOGGED_IN })
  async logIn(@requestBody(loginBody({})) { username, password }: Login) {
    const user = await this.users.findOne({ where: { username: username.toLowerCase() } });
    const correct = await isPassword(password, user?.passwordHash ?? (await nobody));
    if (!user || !correct) {
      throw new HttpErrors.Unauthorized('The username or the password is wrong');
    }
    await this.sessions.start(user.id, this.response);
    return { username: user.username };
  }

  @get('/api/session', { summary: 'Shows who is logged in', responses: LOGGED_IN })
  async show(@inject(SecurityBindings.USER) user: UserProfile) {
    const { username } = await this.users.findById(user[securityId]);
    return { username };
  }

  @del('/api/session', {
    summary: 'Logs out',
    responses: { 204: { description: 'The session has ended' } },
  })
  async logOut() {
    await this.sessions.end(this.response);
  }
}
