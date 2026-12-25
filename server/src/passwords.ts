import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const hash = (password: string, nonce: Buffer, memory: number, passes: number) =>
  promisify(argon2)('argon2id', {
    message: password,
    nonce,
    memory,
    passes,
    parallelism: 1,
    tagLength: 32,
  });

const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '');

/** Returns the usual text for Argon2, which also contains the salt and the settings */
export async function hashPassword(password: string) {
  const [memory, passes, salt] = [19_456, 2, randomBytes(16)];
  const result = await hash(password, salt, memory, passes);
  return `$argon2id$v=19$m=${memory},t=${passes},p=1$${encode(salt)}$${encode(result)}`;
}

export async function isPassword(password: string, saved: string) {
  const [, memory, passes, salt, expected] =
    /m=(\d+),t=(\d+),p=1\$([^$]+)\$([^$]+)$/.exec(saved) ?? [];
  if (!salt || !expected) {
    throw new Error('This is not a password hash');
  }
  const result = await hash(password, Buffer.from(salt, 'base64'), Number(memory), Number(passes));
  return timingSafeEqual(result, Buffer.from(expected, 'base64'));
}
