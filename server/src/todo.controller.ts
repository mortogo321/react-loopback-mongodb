import { inject } from '@loopback/core';
import { type HasManyRepository, repository } from '@loopback/repository';
import {
  del,
  get,
  getModelSchemaRef,
  HttpErrors,
  param,
  patch,
  post,
  requestBody,
} from '@loopback/rest';
import { SecurityBindings, securityId, type UserProfile } from '@loopback/security';
import { Todo } from './todo.model';
import { TodoRepository } from './todo.repository';
import { UserRepository } from './user.repository';

const MAX_TODOS = 1000;

const json = (schema: object) => ({ content: { 'application/json': { schema } } });

const TODO = { description: 'The todo', ...json(getModelSchemaRef(Todo, { exclude: ['userId'] })) };

const todoId = param.path.string('id', { schema: { type: 'string', pattern: '^[0-9a-f]{24}$' } });

const notFound = () => new HttpErrors.NotFound('There is no such todo');

export class TodoController {
  /** Only the todos of the user who is logged in */
  private readonly todos: HasManyRepository<Todo>;
  private readonly userId: string;

  constructor(
    @inject(SecurityBindings.USER) user: UserProfile,
    @repository(UserRepository) users: UserRepository,
    @repository(TodoRepository) private readonly allTodos: TodoRepository,
  ) {
    this.userId = user[securityId];
    this.todos = users.todos(this.userId);
  }

  @get('/api/todos', {
    summary: 'Lists your todos',
    responses: {
      200: {
        description: 'Open todos first, sorted by day',
        ...json({ type: 'array', items: getModelSchemaRef(Todo, { exclude: ['userId'] }) }),
      },
    },
  })
  list() {
    return this.todos.find({ order: ['done ASC', 'dueDate ASC', 'id ASC'] });
  }

  @post('/api/todos', { summary: 'Adds a todo', responses: { 200: TODO } })
  async create(
    @requestBody({
      required: true,
      ...json(getModelSchemaRef(Todo, { title: 'NewTodo', exclude: ['id', 'userId'] })),
    })
    todo: Omit<Todo, 'id' | 'userId'>,
  ) {
    const { count } = await this.allTodos.count({ userId: this.userId });
    if (count >= MAX_TODOS) {
      throw new HttpErrors.Conflict(`You have ${MAX_TODOS} todos. Please delete one first.`);
    }
    return this.todos.create(todo);
  }

  @get('/api/todos/{id}', { summary: 'Shows a todo', responses: { 200: TODO } })
  async show(@todoId id: string) {
    const [todo] = await this.todos.find({ where: { id } });
    if (!todo) {
      throw notFound();
    }
    return todo;
  }

  @patch('/api/todos/{id}', {
    summary: 'Changes a todo',
    responses: { 204: { description: 'The todo is changed' } },
  })
  async change(
    @todoId id: string,
    @requestBody({
      required: true,
      ...json(
        getModelSchemaRef(Todo, { title: 'TodoChange', partial: true, exclude: ['id', 'userId'] }),
      ),
    })
    todo: Partial<Todo>,
  ) {
    const { count } = await this.todos.patch(todo, { id });
    if (!count) {
      throw notFound();
    }
  }

  @del('/api/todos/{id}', {
    summary: 'Deletes a todo',
    responses: { 204: { description: 'The todo is deleted' } },
  })
  async delete(@todoId id: string) {
    const { count } = await this.todos.delete({ id });
    if (!count) {
      throw notFound();
    }
  }
}
