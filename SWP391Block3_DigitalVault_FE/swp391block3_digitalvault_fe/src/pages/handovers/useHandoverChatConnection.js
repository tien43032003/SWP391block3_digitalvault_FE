import { HubConnectionBuilder } from '@microsoft/signalr'
import { useEffect, useState } from 'react'
import { getAccessToken } from '../../utils/tokenStorage'

const HUB_URL = import.meta.env.VITE_HUB_URL || (import.meta.env.DEV
  ? '/hubs/chat'
  : 'https://legacyvault-be.onrender.com/hubs/chat')
const RETRY_DELAY = 5000

export function useHandoverChatConnection(requestId, reload) {
  const [status, setStatus] = useState(() => getAccessToken() ? 'connecting' : 'offline')

  useEffect(() => {
    if (!getAccessToken()) return

    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, { accessTokenFactory: () => getAccessToken() ?? '', withCredentials: false })
      .withAutomaticReconnect()
      .build()
    let disposed = false
    let retryTimer
    let reloadTimer

    function syncHistory() {
      if (disposed || reloadTimer !== undefined) return
      reloadTimer = window.setTimeout(() => {
        reloadTimer = undefined
        if (!disposed) reload()
      }, 150)
    }

    function retry() {
      if (disposed || retryTimer !== undefined) return
      setStatus('offline')
      syncHistory()
      retryTimer = window.setTimeout(() => {
        retryTimer = undefined
        void start()
      }, RETRY_DELAY)
    }

    async function join() {
      if (disposed) return
      try {
        await connection.invoke('JoinHandoverChat', Number(requestId))
        if (disposed) return
        setStatus('connected')
        syncHistory()
      } catch {
        if (!disposed) {
          await connection.stop().catch(() => {})
          retry()
        }
      }
    }

    async function start() {
      if (disposed || !getAccessToken()) return
      setStatus('connecting')
      try {
        await connection.start()
        await join()
      } catch {
        retry()
      }
    }

    function receiveMessage(event) {
      // Older servers send the saved message DTO in the same event without requestId.
      if (event?.requestId == null || Number(event.requestId) === Number(requestId)) syncHistory()
    }

    connection.on('ReceiveMessage', receiveMessage)
    connection.onreconnecting(() => {
      if (disposed) return
      setStatus('reconnecting')
      syncHistory()
    })
    connection.onreconnected(join)
    connection.onclose(retry)
    void start()

    return () => {
      disposed = true
      window.clearTimeout(retryTimer)
      window.clearTimeout(reloadTimer)
      connection.off('ReceiveMessage', receiveMessage)
      void connection.stop().catch(() => {})
    }
  }, [requestId, reload])

  return status
}
