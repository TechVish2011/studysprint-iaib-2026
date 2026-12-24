/**
 * Safe scientific expression evaluator (no eval / no Function constructor).
 * Supports +, -, *, /, ^, %, !, parentheses, constants (pi, e, ANS),
 * and functions: sin, cos, tan, asin, acos, atan, log, ln, sqrt, abs.
 */

function factorial(n) {
  if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n || n > 170) {
    throw new Error('Invalid factorial');
  }
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  const s = String(expr || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt');

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i += 1;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        ident += s[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if ('+-*/^%()!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected symbol: ${ch}`);
  }

  return tokens;
}

export function evaluateScientific(expression, { angleMode = 'DEG', ans = 0 } = {}) {
  const raw = String(expression || '').trim();
  if (!raw) return { ok: false, error: 'Enter an expression' };

  try {
    const tokens = tokenize(raw);
    let pos = 0;

    const peek = () => tokens[pos] || null;
    const consume = () => {
      const t = tokens[pos];
      pos += 1;
      return t;
    };

    const toRad = (x) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
    const fromRad = (x) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);

    function parseExpression() {
      let left = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
        const op = consume().value;
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left /= right;
        } else {
          left %= right;
        }
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        const exp = parsePower();
        base = base ** exp;
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().type === 'op' && peek().value === '!') {
        consume();
        val = factorial(val);
      }
      return val;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw new Error('Incomplete expression');

      if (t.type === 'num') {
        consume();
        return t.value;
      }

      if (t.type === 'op' && t.value === '(') {
        consume();
        const val = parseExpression();
        if (!peek() || peek().value !== ')') throw new Error('Missing closing parenthesis');
        consume();
        return val;
      }

      if (t.type === 'ident') {
        consume();
        const name = t.value;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        if (name === 'ans') return Number(ans) || 0;

        if (!peek() || peek().value !== '(') {
          throw new Error(`Expected "(" after ${name}`);
        }
        consume();
        const arg = parseExpression();
        if (!peek() || peek().value !== ')') throw new Error('Missing closing parenthesis');
        consume();

        switch (name) {
          case 'sin':
            return Math.sin(toRad(arg));
          case 'cos':
            return Math.cos(toRad(arg));
          case 'tan':
            return Math.tan(toRad(arg));
          case 'asin':
            return fromRad(Math.asin(arg));
          case 'acos':
            return fromRad(Math.acos(arg));
          case 'atan':
            return fromRad(Math.atan(arg));
          case 'sqrt':
            if (arg < 0) throw new Error('Negative sqrt');
            return Math.sqrt(arg);
          case 'log':
            if (arg <= 0) throw new Error('Invalid log input');
            return Math.log10(arg);
          case 'ln':
            if (arg <= 0) throw new Error('Invalid ln input');
            return Math.log(arg);
          case 'abs':
            return Math.abs(arg);
          default:
            throw new Error(`Unknown function: ${name}`);
        }
      }

      throw new Error('Invalid syntax');
    }

    const result = parseExpression();
    if (pos !== tokens.length) throw new Error('Unexpected trailing input');
    if (!Number.isFinite(result)) throw new Error('Result out of range');

    const rounded = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
    return { ok: true, value: rounded, formatted: String(rounded) };
  } catch (err) {
    return { ok: false, error: err?.message || 'Invalid expression' };
  }
}
