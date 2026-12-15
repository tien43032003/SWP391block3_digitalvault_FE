import { useCallback, useEffect, useState } from 'react'

export function useWorkspaceData(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setVersion((value) => value + 1), [])

  useEffect(() => {
    let active = true
    load().then(
      (data) => { if (active) setResult({ load, version, data }) },
      (error) => { if (active) setResult({ load, version, error }) },
    )
    return () => { active = false }
  }, [load, version])

  const sameResource = result?.load === load
  return {
    data: sameResource ? result.data : undefined,
    error: sameResource && result.version === version ? result.error : undefined,
    loading: !sameResource || result.version !== version,
    reload,
  }
}

export function useWorkspaceAction(onSuccess) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')

  async function run(action, message) {
    if (busy) return false
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      const result = await action()
      await onSuccess?.(result)
      setNotice((typeof message === 'function' ? message(result) : message) || '')
      return true
    } catch (failure) {
      setError(failure)
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, notice, run }
}
