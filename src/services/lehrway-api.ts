const API_URL = '/api'
const TIMEOUT_MS = 20_000

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public requestId: string | null = null,
    public code = 'http',
  ) {
    super(
      requestId
        ? `${message} Fehlernummer: ${requestId}`
        : message,
    )

    this.name = 'ApiError'
  }
}

function reference(value: unknown) {
  return typeof value === 'string' &&
  /^[a-zA-Z0-9-]{1,80}$/.test(value)
    ? value
    : null
}

function fallbackMessage(status: number) {
  if (status === 401) {
    return 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'
  }

  if (status === 403) {
    return 'Du darfst diese Aktion nicht ausführen.'
  }

  if (status === 404) {
    return 'Die angefragten Daten oder der API-Endpunkt wurden nicht gefunden.'
  }

  if (status === 409) {
    return 'Die Daten haben sich geändert. Bitte aktualisiere die Ansicht.'
  }

  if (status === 413) {
    return 'Die Anfrage ist zu groß.'
  }

  if (status === 429) {
    return 'Zu viele Anfragen. Bitte warte einen Moment.'
  }

  if (
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return 'Der Server ist vorübergehend nicht verfügbar. Bitte versuche es später erneut.'
  }

  if (status >= 500) {
    return 'Die Anfrage konnte wegen eines Serverfehlers nicht abgeschlossen werden.'
  }

  return 'Die Anfrage konnte nicht verarbeitet werden.'
}

export async function request<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  headers.set('X-Lehrway-Request', '1')

  const controller = new AbortController()
  const abort = () => controller.abort()

  options.signal?.addEventListener(
    'abort',
    abort,
    { once: true },
  )

  if (options.signal?.aborted) {
    controller.abort()
  }

  let timedOut = false

  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, TIMEOUT_MS)

  const isWrite = ![
    'GET',
    'HEAD',
    'OPTIONS',
  ].includes(
    (options.method || 'GET').toUpperCase(),
  )

  const uncertain = isWrite
    ? ' Prüfe vor einem erneuten Versuch, ob die Änderung bereits gespeichert wurde.'
    : ''

  try {
    const response = await fetch(API_URL + path, {
      ...options,
      credentials: 'include',
      cache: 'no-store',
      headers,
      signal: controller.signal,
    })

    let requestId = reference(
      response.headers.get('X-Request-Id'),
    )

    const noBody =
      response.status === 204 ||
      response.status === 205 ||
      options.method?.toUpperCase() === 'HEAD'

    let data: unknown = null
    let validJson = false

    const contentType =
      response.headers.get('Content-Type') || ''

    if (
      !noBody &&
      /\bapplication\/(?:[a-z0-9.-]+\+)?json\b/i.test(contentType)
    ) {
      try {
        data = await response.json()
        validJson = true
      } catch {
        if (controller.signal.aborted) {
          throw new Error('aborted')
        }
      }
    }

    const body =
      data &&
      typeof data === 'object' &&
      !Array.isArray(data)
        ? data as Record<string, unknown>
        : null

    requestId =
      requestId ||
      reference(body?.requestId)

    if (!response.ok) {
      const serverMessage = body?.message

      const message =
        response.status < 500 &&
        typeof serverMessage === 'string' &&
        serverMessage.trim() &&
        serverMessage.length <= 500 &&
        !/[<>]/.test(serverMessage)
          ? serverMessage
          : fallbackMessage(response.status)

      throw new ApiError(
        response.status,
        message,
        requestId,
      )
    }

    if (noBody) {
      return null as T
    }

    if (!validJson) {
      throw new ApiError(
        502,
        'Der Server hat keine gültige JSON-Antwort geliefert.' +
        uncertain,
        requestId,
        'invalid-response',
      )
    }

    return data as T
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }

    if (options.signal?.aborted) {
      throw new ApiError(
        0,
        'Die Anfrage wurde abgebrochen.' + uncertain,
        null,
        'aborted',
      )
    }

    if (timedOut) {
      throw new ApiError(
        0,
        'Der Server hat nicht rechtzeitig geantwortet.' +
        uncertain,
        null,
        'timeout',
      )
    }

    throw new ApiError(
      0,
      'Der Server ist nicht erreichbar. Bitte prüfe deine Verbindung.' +
      uncertain,
      null,
      'network',
    )
  } finally {
    clearTimeout(timeout)

    options.signal?.removeEventListener(
      'abort',
      abort,
    )
  }
}

export function json(
  method: string,
  data?: unknown,
): RequestInit {
  return {
    method,
    ...(
      data === undefined
        ? {}
        : {
          body: JSON.stringify(data),
        }
    ),
  }
}
