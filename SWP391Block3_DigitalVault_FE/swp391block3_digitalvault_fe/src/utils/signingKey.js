// Khóa ký số RSA chạy hoàn toàn trong trình duyệt (Web Crypto).
// Thuật toán khớp BE: RSASSA-PKCS1-v1_5 + SHA-256, ký trên nội dung nguyên bản của tệp.
// Khóa bí mật chỉ nằm trong bộ nhớ của tab này, không bao giờ gửi lên server.
const ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const INVALID_PRIVATE = 'Tệp khóa bí mật không hợp lệ. Hãy chọn đúng tệp .pem đã tải về khi tạo khóa.'

// Trường tệp được ký, theo thứ tự ưu tiên (form thẩm định/gửi thẩm định dùng Evidence)
const SIGNABLE_FIELDS = ['File', 'Evidence']

let activeKey = null

export const getActiveKey = () => activeKey
export const setActiveKey = (key) => { activeKey = key }
export const clearActiveKey = () => { activeKey = null }

function toPem(label, buffer) {
  const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))
  return `-----BEGIN ${label}-----\n${base64.match(/.{1,64}/g).join('\n')}\n-----END ${label}-----`
}

function fromPem(pem, label) {
  const match = new RegExp(`^-----BEGIN ${label}-----([\\s\\S]+?)-----END ${label}-----$`).exec(String(pem).trim())
  if (!match) return null
  try {
    return Uint8Array.from(atob(match[1].replace(/\s+/g, '')), (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

export async function generateKeyPair() {
  const { subtle } = globalThis.crypto
  const pair = await subtle.generateKey(
    { ...ALGORITHM, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify'],
  )
  return {
    publicKeyPem: toPem('PUBLIC KEY', await subtle.exportKey('spki', pair.publicKey)),
    privateKeyPem: toPem('PRIVATE KEY', await subtle.exportKey('pkcs8', pair.privateKey)),
  }
}

// Khóa bí mật nhập vào không xuất lại được nữa (extractable = false)
export async function importPrivateKey(pem) {
  const der = fromPem(pem, 'PRIVATE KEY')
  if (!der) throw new Error(INVALID_PRIVATE)
  try {
    return await globalThis.crypto.subtle.importKey('pkcs8', der, ALGORITHM, false, ['sign'])
  } catch {
    throw new Error(INVALID_PRIVATE)
  }
}

export async function importPublicKey(pem) {
  const der = fromPem(pem, 'PUBLIC KEY')
  if (!der) throw new Error('Khóa công khai không hợp lệ.')
  return globalThis.crypto.subtle.importKey('spki', der, ALGORITHM, true, ['verify'])
}

export async function signBytes(privateKey, bytes) {
  return new Uint8Array(await globalThis.crypto.subtle.sign(ALGORITHM.name, privateKey, bytes))
}

export function verifyBytes(publicKey, bytes, signature) {
  return globalThis.crypto.subtle.verify(ALGORITHM.name, publicKey, signature, bytes)
}

// FileReader chạy được cả trên trình duyệt lẫn jsdom (Blob.arrayBuffer không có ở mọi môi trường)
const readBytes = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(new Uint8Array(reader.result))
  reader.onerror = () => reject(reader.error)
  reader.readAsArrayBuffer(file)
})

// Chữ ký rời (tệp .sig) của một tệp bằng khóa đang nạp; chưa nạp khóa thì trả undefined
export async function signatureFor(file) {
  if (!activeKey) return undefined
  return new File([await signBytes(activeKey, await readBytes(file))], file.name + '.sig')
}

// Có khóa đang nạp thì luôn tự ký tệp đã chọn và ghi đè tệp .sig chọn tay (tránh gắn nhầm chữ ký của tài liệu khác)
export async function attachSignature(formData) {
  if (!activeKey) return
  const field = SIGNABLE_FIELDS.find((name) => {
    const value = formData.get(name)
    return value instanceof File && value.name
  })
  if (!field) return
  formData.set('Signature', await signatureFor(formData.get(field)))
}

// Khóa bí mật có khớp khóa công khai đã đăng ký không: ký thử một đoạn rồi kiểm bằng khóa công khai
export async function keyMatchesPublic(privateKey, publicKeyPem) {
  const sample = new TextEncoder().encode('kiem-tra-khoa')
  const signature = await signBytes(privateKey, sample)
  return verifyBytes(await importPublicKey(publicKeyPem), sample, signature)
}
