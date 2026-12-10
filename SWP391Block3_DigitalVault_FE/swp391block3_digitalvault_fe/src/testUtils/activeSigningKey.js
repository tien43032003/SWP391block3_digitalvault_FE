import { generateKeyPair, importPrivateKey, setActiveKey } from '../utils/signingKey'

// Test của các khu vực sau cổng ký số: nạp sẵn một khóa ký thật (tạo một lần cho cả file test)
let cached = null
export async function activateTestSigningKey() {
  cached ??= generateKeyPair().then(({ privateKeyPem }) => importPrivateKey(privateKeyPem))
  setActiveKey(await cached)
}
