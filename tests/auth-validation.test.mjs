import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRegistrationInput } from '../src/services/authValidation.js';

test('registration validation rejects invalid name, email, and short passwords', () => {
  assert.match(
    validateRegistrationInput({ name: 'A', email: 'student@example.com', password: 'password' }),
    /full name/
  );
  assert.match(
    validateRegistrationInput({ name: 'Student', email: 'not-an-email', password: 'password' }),
    /valid email/
  );
  assert.match(
    validateRegistrationInput({ name: 'Student', email: 'student@example.com', password: '12345' }),
    /at least 6/
  );
});

test('registration validation accepts a valid account', () => {
  assert.equal(
    validateRegistrationInput({
      name: 'Student Name',
      email: 'student@example.com',
      password: 'stronger1',
    }),
    ''
  );
});
