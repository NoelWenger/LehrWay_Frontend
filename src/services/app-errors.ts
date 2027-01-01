import { ref } from 'vue'
import { ApiError } from './lehrway-api'

export const appError = ref('')

export function reportAppError(
  error: unknown,
  source: string,
) {
  if (
    error instanceof ApiError &&
    error.code === 'aborted'
  ) {
    return
  }

  appError.value = error instanceof ApiError
    ? error.message
    : 'Ein unerwarteter Fehler ist aufgetreten. Bitte lade die Seite neu.'

  // Keine Formulardaten oder vollständigen
  // Fehlerobjekte protokollieren.
  console.error('[Lehrway]', {
    source,
    status: error instanceof ApiError
      ? error.status
      : null,
    requestId: error instanceof ApiError
      ? error.requestId
      : null,
  })
}

export function clearAppError() {
  appError.value = ''
}
