// Nhớ khóa ký bí mật trong IndexedDB của trình duyệt để F5 không phải nạp lại.
// Khóa được nhập với extractable = false nên không ai đọc lại được nội dung khóa, chỉ dùng để ký.
// Mọi hàm đều không ném lỗi khi trình duyệt chặn IndexedDB (chế độ riêng tư...): khi đó chỉ mất tiện ích nhớ khóa.
const DB_NAME = 'lv-signing'
const STORE = 'keys'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(mode, work) {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = work(tx.objectStore(STORE))
      if (mode === 'readonly') {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      } else {
        tx.oncomplete = () => resolve(undefined)
        tx.onerror = () => reject(tx.error)
      }
    })
  } catch {
    return mode === 'readonly' ? null : undefined
  }
}

export const saveKey = (userId, key) => run('readwrite', (store) => store.put(key, String(userId)))
export const loadKey = async (userId) => (await run('readonly', (store) => store.get(String(userId)))) ?? null
export const clearKeys = () => run('readwrite', (store) => store.clear())
