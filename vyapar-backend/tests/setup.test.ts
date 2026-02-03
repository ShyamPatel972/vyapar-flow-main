import { describe, it, expect } from 'vitest';

describe('Project Setup', () => {
  it('should have basic test infrastructure working', () => {
    expect(true).toBe(true);
  });

  it('should be able to import Node.js modules', () => {
    const fs = require('fs');
    expect(typeof fs.existsSync).toBe('function');
  });
});