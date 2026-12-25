import { Entity, model, property } from '@loopback/repository';

@model({
  settings: {
    hiddenProperties: ['userId'],
    indexes: { userId: { userId: 1 } },
  },
})
export class Todo extends Entity {
  @property({ id: true, generated: true, mongodb: { dataType: 'ObjectID' } })
  id: string;

  @property({ required: true, mongodb: { dataType: 'ObjectID' } })
  userId: string;

  @property({ required: true, jsonSchema: { maxLength: 200, pattern: '\\S' } })
  title: string;

  @property({ default: '', jsonSchema: { maxLength: 2000 } })
  description: string;

  /** A day like 2026-12-31. It is a text, because it is the same day in every time zone. */
  @property({ required: true, jsonSchema: { format: 'date' } })
  dueDate: string;

  @property({ default: false })
  done: boolean;
}
