import { type Getter, inject } from '@loopback/core';
import {
  DefaultCrudRepository,
  type HasManyRepositoryFactory,
  juggler,
  repository,
} from '@loopback/repository';
import type { Todo } from './todo.model';
import { TodoRepository } from './todo.repository';
import { User } from './user.model';

export class UserRepository extends DefaultCrudRepository<User, string> {
  /** The todos of one user. Its queries never find or change those of other users. */
  readonly todos: HasManyRepositoryFactory<Todo, string>;

  constructor(
    @inject('datasources.mongodb') database: juggler.DataSource,
    @repository.getter(TodoRepository) getTodos: Getter<TodoRepository>,
  ) {
    super(User, database);
    this.todos = this.createHasManyRepositoryFactoryFor('todos', getTodos);
  }
}
