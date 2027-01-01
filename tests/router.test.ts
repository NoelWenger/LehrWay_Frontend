import { beforeEach, expect, it, vi } from 'vitest'
const session = vi.hoisted(() => ({ load: vi.fn() }))
vi.mock('@/services/auth', async () => { const { ref } = await import('vue'); return { loadCurrentUser: session.load, currentUser: ref(null) } })
const { default: router } = await import('@/router')

beforeEach(async () => {
  session.load.mockReset()
  await router.push('/')
})

it('Login, Registrierung und Bestätigung sind ohne Sitzung erreichbar', async () => {
  for (const path of ['/register', '/email-bestaetigen', '/']) {
    await router.push(path)
    expect(router.currentRoute.value.path).toBe(path)
  }
  expect(session.load).not.toHaveBeenCalled()
})

it('fehlende Sitzung führt zum Login mit Sitzungsgrund', async () => {
  session.load.mockResolvedValue(null)
  await router.push('/profil')
  expect(router.currentRoute.value.path).toBe('/')
  expect(router.currentRoute.value.query.reason).toBe('session')
})

it('normaler Benutzer darf planen, aber nicht auf die Adminseite', async () => {
  session.load.mockResolvedValue({ id: 1, rolle: 'user' })
  for (const path of ['/home', '/lehrgang', '/logs', '/profil']) {
    await router.push(path)
    expect(router.currentRoute.value.path).toBe(path)
  }
  await router.push('/benutzer')
  expect(router.currentRoute.value.path).toBe('/home')
})

it('Administrator darf die Adminseite öffnen', async () => {
  session.load.mockResolvedValue({ id: 1, rolle: 'admin' })
  await router.push('/benutzer')
  expect(router.currentRoute.value.path).toBe('/benutzer')
})

