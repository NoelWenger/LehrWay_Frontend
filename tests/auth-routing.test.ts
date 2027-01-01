import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from '@/services/lehrway-api'
import { currentUser, loadCurrentUser, logout } from '@/services/auth'
import { confirmAction, confirmationState, resolveConfirmation } from '@/composables/useConfirm'
import { appError, clearAppError, reportAppError } from '@/services/app-errors'

vi.mock('@/services/lehrway-api', async importOriginal => ({ ...(await importOriginal<object>()), request: vi.fn() }))
beforeEach(() => {
  currentUser.value = null
  vi.mocked(request).mockReset()
  clearAppError()
  resolveConfirmation(false)
})

describe('Sitzungszustand', () => {
  it('lädt den aktuellen Benutzer vom Server', async () => {
    const user = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' }
    vi.mocked(request).mockResolvedValue({ user })
    expect(await loadCurrentUser()).toEqual(user)
    expect(currentUser.value).toEqual(user)
  })
  it('401 beendet den lokalen Sitzungszustand', async () => {
    currentUser.value = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' }
    vi.mocked(request).mockRejectedValue(new ApiError(401, 'Abgelaufen'))
    expect(await loadCurrentUser()).toBeNull()
  })
  it('503 wird nicht als Abmeldung behandelt', async () => {
    const user = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' as const }
    currentUser.value = user
    vi.mocked(request).mockRejectedValue(new ApiError(503, 'Nicht verfügbar'))
    await expect(loadCurrentUser()).rejects.toMatchObject({ status: 503 })
    expect(currentUser.value).toEqual(user)
  })
  it('Logout entfernt lokalen Zustand erst nach erfolgreicher Serverantwort', async () => {
    currentUser.value = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' }
    vi.mocked(request).mockRejectedValueOnce(new ApiError(503, 'Nicht verfügbar'))
    await expect(logout()).rejects.toThrow()
    expect(currentUser.value?.id).toBe(1)
    vi.mocked(request).mockResolvedValueOnce({ success: true })
    await logout()
    expect(currentUser.value).toBeNull()
  })
})

describe('Bestätigungsdialog und globale Fehler', () => {
  it('nur ein Dialog gleichzeitig; Abbrechen und Bestätigen liefern das Ergebnis', async () => {
    const pending = confirmAction({ title: 'Löschen?', message: 'Test' })
    expect(confirmationState.open).toBe(true)
    expect(await confirmAction({ title: 'Zweiter', message: 'Test' })).toBe(false)
    resolveConfirmation(false)
    expect(await pending).toBe(false)
    const next = confirmAction({ title: 'Speichern?', message: 'Test' })
    resolveConfirmation(true)
    expect(await next).toBe(true)
    expect(confirmationState.open).toBe(false)
  })
  it('Abbrüche erzeugen keine globale Fehlermeldung', () => {
    reportAppError(new ApiError(0, 'Abgebrochen', null, 'aborted'), 'test')
    expect(appError.value).toBe('')
  })
  it('unerwartete Fehler werden ohne ihren möglicherweise privaten Inhalt angezeigt und geloggt', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    reportAppError(new Error('privater geheimer Inhalt'), 'test')
    expect(appError.value).not.toContain('geheimer')
    expect(JSON.stringify(log.mock.calls)).not.toContain('geheimer')
    clearAppError()
    expect(appError.value).toBe('')
  })
})
