import { readonly, ref, watch } from 'vue'
import { currentUser } from './auth'
import { ApiError, json, request } from './lehrway-api'

export type ThemeMode = 'system' | 'light' | 'dark'

interface ThemeResponse {
  userId: number
  mode: ThemeMode
}

const storageKey = 'lehrway.appearance'

const mode = ref<ThemeMode>('system')
const resolved = ref<'light' | 'dark'>('light')
const owner = ref<number | null>(null)
const ready = ref(false)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const message = ref('')

export const themeMode = readonly(mode)
export const resolvedTheme = readonly(resolved)
export const themeOwner = readonly(owner)
export const themeReady = readonly(ready)
export const themeLoading = readonly(loading)
export const themeSaving = readonly(saving)
export const themeError = readonly(error)
export const themeMessage = readonly(message)

let media: MediaQueryList | null = null
let generation = 0
let initialized = false
let pending: AbortController | null = null

function validMode(value: unknown): value is ThemeMode {
  return value === 'system' ||
    value === 'light' ||
    value === 'dark'
}

function parseCache(value: string | null): ThemeResponse | null {
  try {
    const cached = JSON.parse(value ?? 'null')

    return cached &&
    Number.isSafeInteger(cached.userId) &&
    cached.userId > 0 &&
    validMode(cached.mode)
      ? cached
      : null
  } catch {
    return null
  }
}

function readCache() {
  try {
    return parseCache(localStorage.getItem(storageKey))
  } catch {
    return null
  }
}

function cache(value: ThemeResponse | null) {
  try {
    if (value) {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } else {
      localStorage.removeItem(storageKey)
    }
  } catch {
    // Die Datenbank bleibt auch ohne lokalen Cache nutzbar.
  }
}

function applyMode(value: ThemeMode) {
  mode.value = value

  resolved.value = value === 'system'
    ? (media?.matches ? 'dark' : 'light')
    : value

  document.documentElement.dataset.theme = resolved.value
  document.documentElement.style.colorScheme = resolved.value
}

function sameAccount(id: number | null) {
  return id !== null &&
    owner.value === id &&
    currentUser.value?.id === id
}

function checkResponse(value: ThemeResponse, id: number) {
  if (value?.userId !== id || !validMode(value.mode)) {
    throw new Error('Ungültige Darstellungseinstellung erhalten.')
  }
}

export async function reloadTheme() {
  const id = owner.value

  if (!sameAccount(id) || saving.value) return

  const ticket = ++generation

  pending?.abort()

  const controller = new AbortController()
  pending = controller
  loading.value = true
  error.value = ''

  try {
    const value = await request<ThemeResponse>(
      `/profil/darstellung?expectedUserId=${id}`,
      { signal: controller.signal },
    )

    if (ticket !== generation || !sameAccount(id)) return

    checkResponse(value, id!)
    applyMode(value.mode)
    cache(value)
    ready.value = true
  } catch (cause) {
    if (ticket === generation && sameAccount(id)) {
      error.value = cause instanceof ApiError
        ? cause.message
        : 'Darstellung konnte nicht geladen werden.'
    }
  } finally {
    if (ticket === generation) {
      loading.value = false
      pending = null
    }
  }
}

export async function saveTheme(value: ThemeMode) {
  const id = owner.value

  if (
    !validMode(value) ||
    !sameAccount(id) ||
    !ready.value ||
    saving.value
  ) {
    return
  }

  if (value === mode.value) return

  const previous = mode.value
  const ticket = ++generation

  pending?.abort()
  pending = null
  loading.value = false
  saving.value = true
  error.value = ''
  message.value = ''

  applyMode(value)

  try {
    const result = await request<ThemeResponse>(
      '/profil/darstellung',
      json('PUT', {
        mode: value,
        expectedUserId: id,
      }),
    )

    if (ticket !== generation || !sameAccount(id)) return

    checkResponse(result, id!)
    applyMode(result.mode)
    cache(result)

    message.value = 'Darstellung gespeichert.'
  } catch (cause) {
    if (ticket === generation && sameAccount(id)) {
      applyMode(previous)

      error.value = cause instanceof ApiError
        ? cause.message
        : 'Darstellung konnte nicht gespeichert werden.'
    }
  } finally {
    if (ticket === generation) {
      saving.value = false
    }
  }
}

export function initializeTheme() {
  if (initialized) return () => {}

  initialized = true

  media = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

  applyMode(readCache()?.mode ?? 'system')

  const systemChanged = () => {
    if (mode.value === 'system') {
      applyMode('system')
    }
  }

  if (media?.addEventListener) {
    media.addEventListener('change', systemChanged)
  } else {
    media?.addListener(systemChanged)
  }

  const stop = watch(
    () => currentUser.value?.id ?? null,
    (id, previous) => {
      generation++
      pending?.abort()
      pending = null

      owner.value = id
      ready.value = false
      loading.value = false
      saving.value = false
      error.value = ''
      message.value = ''

      if (id !== null) {
        const cached = readCache()

        applyMode(
          cached?.userId === id
            ? cached.mode
            : 'system',
        )

        void reloadTheme()
      } else if (previous != null) {
        applyMode('system')
        cache(null)
      }
    },
    {
      immediate: true,
      flush: 'sync',
    },
  )

  const refresh = () => {
    if (!document.hidden) {
      void reloadTheme()
    }
  }

  const storageChanged = (event: StorageEvent) => {
    if (event.key !== storageKey || saving.value) return

    const value = parseCache(event.newValue)

    if (!value || !sameAccount(value.userId)) return

    generation++
    pending?.abort()
    pending = null
    loading.value = false
    error.value = ''
    message.value = ''

    applyMode(value.mode)
    ready.value = true
  }

  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('storage', storageChanged)

  return () => {
    stop()
    generation++

    pending?.abort()
    pending = null

    if (media?.removeEventListener) {
      media.removeEventListener('change', systemChanged)
    } else {
      media?.removeListener(systemChanged)
    }

    window.removeEventListener('focus', refresh)
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('storage', storageChanged)

    media = null
    owner.value = null
    ready.value = false
    loading.value = false
    saving.value = false
    initialized = false
  }
}
