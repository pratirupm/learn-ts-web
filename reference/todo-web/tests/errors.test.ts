import { expect, test } from 'bun:test';
import {
  Conflict,
  DomainError,
  Forbidden,
  InvalidInput,
  NotFound,
  Unauthorized,
} from '../src/domain/errors';
import { FakeMailer } from '../src/services/mailer';

test('domain errors carry status and code', () => {
  expect(new DomainError('x')).toMatchObject({ status: 400, code: 'bad_request' });
  expect(new InvalidInput('x', { title: 'Required' })).toMatchObject({
    status: 422,
    code: 'invalid_input',
    errors: { title: 'Required' },
  });
  expect(new NotFound()).toMatchObject({ status: 404, code: 'not_found' });
  expect(new Conflict()).toMatchObject({ status: 409, code: 'conflict' });
  expect(new Unauthorized()).toMatchObject({ status: 401, code: 'unauthorized' });
  expect(new Forbidden()).toMatchObject({ status: 403, code: 'forbidden' });
});

test('the fake mailer records messages', async () => {
  const mailer = new FakeMailer();
  await mailer.send({ to: 'a@example.com', subject: 'Hi', text: 'Body' });
  expect(mailer.lastFor('a@example.com')?.subject).toBe('Hi');
  expect(mailer.lastFor('b@example.com')).toBeUndefined();
});
