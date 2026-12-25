import { inject } from '@loopback/core';
import { DefaultCrudRepository, juggler } from '@loopback/repository';
import { Todo } from './todo.model';

export class TodoRepository extends DefaultCrudRepository<Todo, string> {
  constructor(@inject('datasources.mongodb') database: juggler.DataSource) {
    super(Todo, database);
  }
}
