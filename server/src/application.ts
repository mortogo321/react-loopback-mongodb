import { join } from 'node:path';
import {
  AuthenticationBindings,
  AuthenticationComponent,
  registerAuthenticationStrategy,
} from '@loopback/authentication';
import { juggler, RepositoryMixin } from '@loopback/repository';
import { RestApplication } from '@loopback/rest';
import { RestExplorerComponent } from '@loopback/rest-explorer';
import helmet from 'helmet';
import { HealthController } from './health.controller';
import { SessionController } from './session.controller';
import { SessionRepository } from './session.repository';
import { SessionStrategy } from './session.strategy';
import type { Settings } from './settings';
import { TodoController } from './todo.controller';
import { TodoRepository } from './todo.repository';
import { UserRepository } from './user.repository';

// From server/dist/src
const PAGE = join(__dirname, '../../../web/dist');

export class TodoApplication extends RepositoryMixin(RestApplication) {
  constructor({ host, port, mongodbUrl, trustProxy }: Settings) {
    super({
      rest: {
        host,
        port,
        // Other websites cannot use the API
        cors: { origin: false },
        // The explorer has its own copy, which needs a login
        openApiSpec: { disabled: true },
        expressSettings: { 'trust proxy': trustProxy || false },
      },
    });

    this.setMetadata({ name: 'Todos', version: '2.0.0', description: 'A todo list for each user' });

    const database = new juggler.DataSource({
      name: 'mongodb',
      connector: 'mongodb',
      url: mongodbUrl,
      // Otherwise it connects twice, and one of the connections stays open when the server stops
      lazyConnect: true,
      serverSelectionTimeoutMS: 5_000,
      socketTimeoutMS: 30_000,
      // Without it, a title that looks like an ID is saved as an ID
      strictObjectIDCoercion: true,
    });
    this.dataSource(database);
    this.onStop(() => database.disconnect());
    this.repository(UserRepository);
    this.repository(SessionRepository);
    this.repository(TodoRepository);

    // Every endpoint needs a login, except for those with @authenticate.skip()
    this.component(AuthenticationComponent);
    this.configure(AuthenticationBindings.COMPONENT).to({
      defaultMetadata: [{ strategy: 'session' }],
    });
    registerAuthenticationStrategy(this, SessionStrategy);

    this.controller(SessionController);
    this.controller(TodoController);
    this.controller(HealthController);
    this.component(RestExplorerComponent);

    this.servePage();
  }

  private servePage() {
    // The page of the explorer contains a script and styles
    const sources = ({ url }: { url?: string }) =>
      url?.startsWith('/explorer') ? "'self' 'unsafe-inline'" : "'self'";

    this.expressMiddleware(
      'middleware.helmet',
      helmet({
        contentSecurityPolicy: {
          useDefaults: false,
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [sources],
            styleSrc: [sources],
            imgSrc: ["'self'", 'data:'],
            objectSrc: ["'none'"],
            baseUri: ["'none'"],
            formAction: ["'self'"],
            frameAncestors: ["'none'"],
          },
        },
        xFrameOptions: { action: 'deny' },
      }),
    );

    this.middleware(({ request, response }, next) => {
      if (request.path.startsWith('/api/')) {
        response.setHeader('Cache-Control', 'no-store');
      } else if (/^\/(?!explorer|health)[^.]*$/.test(request.path)) {
        // The page has addresses of its own, for example /todos/new. All of them get the same file.
        // Not "/", because that would first send the browser to /todos/new/
        request.url = '/index.html';
      }
      return next();
    });

    // The names of these files contain a hash of the content
    this.static('/assets', join(PAGE, 'assets'), { immutable: true, maxAge: '1y' });
    this.static('/', PAGE);
  }
}
