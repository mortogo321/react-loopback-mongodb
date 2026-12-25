import { Entity, model, property } from '@loopback/repository';

@model({
  settings: {
    // MongoDB deletes a session when it ends
    indexes: { expiresAt: { keys: { expiresAt: 1 }, options: { expireAfterSeconds: 0 } } },
  },
})
export class Session extends Entity {
  /** A hash of the token in the cookie, so nobody can log in with a copy of the database */
  @property({ id: true })
  id: string;

  @property({ required: true, mongodb: { dataType: 'ObjectID' } })
  userId: string;

  @property({ required: true })
  expiresAt: Date;
}
