import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// Mock crypto.subtle for JSDOM
if (typeof window !== 'undefined' && !window.crypto) {
  Object.defineProperty(window, 'crypto', {
    value: require('crypto').webcrypto,
    configurable: true
  })
}
