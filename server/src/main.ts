import { TodoApplication } from './application';
import { settings } from './settings';

async function main() {
  const app = new TodoApplication(settings);
  // Creates the indexes that are missing
  await app.migrateSchema();
  await app.start();
  console.log(`Listening on ${app.restServer.url}`);
}

void main();
