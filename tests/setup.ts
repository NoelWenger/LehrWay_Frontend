import { beforeEach, afterEach, vi } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import { TextEncoder, TextDecoder } from 'node:util'

Object.assign(globalThis, { TextEncoder, TextDecoder })
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Nicht nachgebildeter HTTP-Aufruf im Frontend-Test.')))
})
afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})
