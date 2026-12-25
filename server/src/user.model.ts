import { Entity, hasMany, model, property } from '@loopback/repository';
import { Todo } from './todo.model';

@model({
  settings: {
    hiddenProperties: ['passwordHash'],
    indexes: { username: { keys: { username: 1 }, options: { unique: true } } },
  },
})
export class User extends Entity {
  @property({ id: true, generated: true, mongodb: { dataType: 'ObjectID' } })
  id: string;

  /** In lower case, so that Ann and ann are the same user */
  @property({ required: true })
  username: string;

  @property({ required: true })
  passwordHash: string;

  @hasMany(() => Todo)
  todos?: Todo[];
}
