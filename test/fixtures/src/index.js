/**
 * Greets a person by name.
 * @param {string} name - The name of the person to greet.
 * @returns {string} The greeting message.
 * @example
 * greet('World')
 * // => 'Hello, World!'
 */
export function greet(name) {
  return `Hello, ${name}!`;
}

/**
 * Adds two numbers together.
 * @param {number} a - First number.
 * @param {number} b - Second number.
 * @returns {number} The sum of a and b.
 */
export function add(a, b) {
  return a + b;
}

/**
 * Calculates the factorial of a number.
 * @param {number} n - A non-negative integer.
 * @returns {number} The factorial of n.
 * @deprecated Use the iterative version instead.
 */
export function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}

/**
 * A simple calculator class.
 */
export class Calculator {
  /**
   * Creates a new Calculator.
   * @param {string} [name='Basic'] - The name of this calculator.
   */
  constructor(name = 'Basic') {
    this.name = name;
    this.history = [];
  }

  /**
   * Adds two numbers and records the operation.
   * @param {number} a - First number.
   * @param {number} b - Second number.
   * @returns {number} The sum.
   */
  add(a, b) {
    const result = a + b;
    this.history.push({ op: 'add', a, b, result });
    return result;
  }

  /**
   * Subtracts b from a.
   * @param {number} a - The minuend.
   * @param {number} b - The subtrahend.
   * @returns {number} The difference.
   */
  subtract(a, b) {
    const result = a - b;
    this.history.push({ op: 'subtract', a, b, result });
    return result;
  }

  /**
   * Gets the operation history.
   * @returns {Array} The history of operations.
   */
  getHistory() {
    return this.history;
  }
}

/**
 * Configuration interface for the application.
 * @interface
 */
export class AppConfig {
  /**
   * @param {Object} options - Configuration options.
   * @param {string} options.apiUrl - The API base URL.
   * @param {number} [options.timeout=5000] - Request timeout in ms.
   */
  constructor({ apiUrl, timeout = 5000 }) {
    this.apiUrl = apiUrl;
    this.timeout = timeout;
  }
}

/**
 * The application version.
 * @type {string}
 */
export const VERSION = '1.0.0';

/**
 * Default configuration values.
 * @type {Object}
 */
export const DEFAULTS = {
  port: 8080,
  host: 'localhost',
  debug: false,
};
