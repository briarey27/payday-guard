import { useEffect } from 'react'

import {
  type AccessApiClient,
  getConfiguredAccessApiClient,
} from '@/app/access/access-api'
import {
  accessStoreSelectors,
  applyAccessSession,
  clearAccessSession,
  markAccessSessionError,
  markAccessSessionLoading,
  useAccessStore,
} from '@/app/access/access-store'

let bootstrapPromise: Promise<void> | null = null

export async function refreshAccessSession(client: AccessApiClient) {
  markAccessSessionLoading()

  try {
    applyAccessSession(await client.getSession())
  } catch {
    markAccessSessionError()
    throw new Error('Unable to refresh access session.')
  }
}

export function bootstrapAccessSession(client = getConfiguredAccessApiClient()) {
  if (bootstrapPromise) {
    return bootstrapPromise
  }

  if (!client) {
    clearAccessSession()
    return Promise.resolve()
  }

  bootstrapPromise = refreshAccessSession(client)
    .catch(() => undefined)
    .finally(() => {
      bootstrapPromise = null
    })

  return bootstrapPromise
}

export function useAccessSessionBootstrap() {
  const sessionStatus = useAccessStore(accessStoreSelectors.sessionStatus)

  useEffect(() => {
    if (sessionStatus === 'idle') {
      void bootstrapAccessSession()
    }
  }, [sessionStatus])
}
