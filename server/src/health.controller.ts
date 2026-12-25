import { authenticate } from '@loopback/authentication';
import { inject } from '@loopback/core';
import { juggler } from '@loopback/repository';
import { get } from '@loopback/rest';

export class HealthController {
  constructor(@inject('datasources.mongodb') private readonly database: juggler.DataSource) {}

  @authenticate.skip()
  @get('/health', {
    summary: 'Shows that the server and MongoDB are running',
    responses: { 200: { description: 'Both are running' } },
  })
  async check() {
    await this.database.ping();
    return { status: 'ok' };
  }
}
