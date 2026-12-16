import { beforeEach, describe, expect, it } from 'vitest'
import { clearKeys, loadKey, saveKey } from './keyStore'

// IndexedDB giả tối thiểu: đủ cho open/createObjectStore/put/get/clear
function fakeIndexedDb() {
  const stores = {}
  const request = (work) => {
    const req = {}
    queueMicrotask(() => { req.result = work(); req.onsuccess?.({ target: req }) })
    return req
  }
  const db = {
    createObjectStore: (name) => { stores[name] = new Map() },
    objectStoreNames: { contains: (name) => name in stores },
    transaction: (name) => {
      const tx = { oncomplete: null }
      const done = () => queueMicrotask(() => tx.oncomplete?.())
      tx.objectStore = () => ({
        put: (value, key) => { const r = request(() => { stores[name].set(key, value) }); done(); return r },
        get: (key) => request(() => stores[name].get(key)),
        clear: () => { const r = request(() => { stores[name].clear() }); done(); return r },
      })
      return tx
    },
  }
  return {
    open: () => {
      const req = { result: db }
      queueMicrotask(() => {
        if (!('keys' in stores)) req.onupgradeneeded?.({ target: req })
        req.onsuccess?.({ target: req })
      })
      return req
    },
  }
}

describe('keyStore', () => {
  beforeEach(() => { globalThis.indexedDB = fakeIndexedDb() })

  it('loadKey_NothingSaved_ReturnsNull', async () => {
    expect(await loadKey(7)).toBeNull()
  })

  it('saveKey_ThenLoad_ReturnsSameKeyForThatUser', async () => {
    const key = { type: 'private' }
    await saveKey(7, key)

    expect(await loadKey(7)).toBe(key)
    expect(await loadKey(8)).toBeNull()
  })

  it('clearKeys_AfterSave_RemovesEveryKey', async () => {
    await saveKey(7, { type: 'private' })
    await clearKeys()

    expect(await loadKey(7)).toBeNull()
  })

  it('loadKey_IndexedDbUnavailable_ReturnsNullWithoutThrowing', async () => {
    globalThis.indexedDB = undefined

    expect(await loadKey(7)).toBeNull()
    await expect(saveKey(7, {})).resolves.toBeUndefined()
    await expect(clearKeys()).resolves.toBeUndefined()
  })
})
