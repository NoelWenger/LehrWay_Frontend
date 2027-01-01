import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, json, request } from '@/services/lehrway-api'

const response = (data: unknown, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json', ...headers },
})

describe('Gemeinsamer API-Client', () => {
  const fetchMock = vi.fn()
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock) })

  it('sendet Sitzung, App-Header und JSON ohne Browsercache', async () => {
    fetchMock.mockResolvedValue(response({ ok: true }))
    expect(await request('/test', json('POST', { value: 1 }))).toEqual({ ok: true })
    const [url, options] = fetchMock.mock.calls[0]!
      expect(url).toBe('/api/test')
    expect(options.credentials).toBe('include')
    expect(options.cache).toBe('no-store')
    expect(options.headers.get('X-Lehrway-Request')).toBe('1')
    expect(JSON.parse(options.body)).toEqual({ value: 1 })
  })

  it.each([400, 401, 403, 404, 409, 429])('zeigt verständliche Serverfehler %i mit Request-ID', async status => {
    fetchMock.mockResolvedValue(response({ message: 'Eine verständliche Meldung.' }, status, { 'X-Request-Id': 'test-reference' }))
    await expect(request('/test')).rejects.toMatchObject({ status, requestId: 'test-reference', message: expect.stringContaining('Eine verständliche Meldung.') })
  })

  it('übernimmt keine internen 500-Fehler oder HTML-Nachrichten', async () => {
    fetchMock.mockResolvedValueOnce(response({ message: 'SQL Passwort geheim' }, 500))
    await expect(request('/test')).rejects.not.toThrow('geheim')
    fetchMock.mockResolvedValueOnce(response({ message: '<script>secret</script>' }, 400))
    await expect(request('/test')).rejects.not.toThrow('<script>')
  })

  it('findet Request-ID auch im Antwortkörper', async () => {
    fetchMock.mockResolvedValue(response({ message: 'Konflikt', requestId: 'body-reference' }, 409))
    await expect(request('/test')).rejects.toMatchObject({ requestId: 'body-reference' })
  })

  it('leere 204-Antworten werden akzeptiert', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    expect(await request('/test', json('DELETE'))).toBeNull()
  })

  it.each([
    ['HTML statt JSON', new Response('<html>Fehler</html>', { status: 200, headers: { 'Content-Type': 'text/html' } })],
    ['beschädigtes JSON', new Response('{', { status: 200, headers: { 'Content-Type': 'application/json' } })],
  ])('weist %s zurück', async (_name, result) => {
    fetchMock.mockResolvedValue(result)
    await expect(request('/test')).rejects.toMatchObject({ status: 502, code: 'invalid-response' })
  })

  it('Netzwerkfehler wiederholen Schreibanfragen nicht automatisch', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    await expect(request('/test', json('POST', {}))).rejects.toMatchObject({ code: 'network', message: expect.stringContaining('bereits gespeichert') })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('Timeout wird nach 20 Sekunden abgebrochen', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('abort')))))
    const promise = expect(request('/test')).rejects.toMatchObject({ code: 'timeout' })
    await vi.advanceTimersByTimeAsync(20000)
    await promise
  })

  it('Aufrufer kann eine Anfrage abbrechen', async () => {
    const controller = new AbortController()
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('abort')))))
    const promise = expect(request('/test', { signal: controller.signal })).rejects.toMatchObject({ code: 'aborted' })
    controller.abort()
    await promise
  })

  it('JSON-Helfer lässt fehlenden Body tatsächlich weg', () => {
    expect(json('POST')).toEqual({ method: 'POST' })
    expect(new ApiError(409, 'Konflikt', 'id').message).toContain('Fehlernummer: id')
  })
})
