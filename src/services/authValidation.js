export function validateRegistrationInput({ name, email, password }) {
  if ((name || '').trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim())) {
    return 'Please enter a valid email address.';
  }
  if ((password || '').length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return '';
}
