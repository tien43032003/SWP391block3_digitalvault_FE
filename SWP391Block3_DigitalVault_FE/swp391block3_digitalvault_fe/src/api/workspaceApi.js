import axiosClient from './axiosClient'

export const get = (path, params) => axiosClient.get(path, { params }).then(({ data }) => data)
export const post = (path, body) => axiosClient.post(path, body).then(({ data }) => data)
export const put = (path, body) => axiosClient.put(path, body).then(({ data }) => data)
export const del = (path) => axiosClient.delete(path).then(({ data }) => data)

export async function getOptional(path) {
  try {
    return await get(path)
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

export function fileForm(fields) {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null && value !== '' && !(value instanceof File && !value.name)) form.append(name, value)
  }
  return form
}

// BE không trả file nữa mà nén zip có mật khẩu và gửi về email của người dùng; kết quả là JSON mô tả việc đã gửi
export const requestDelivery = (path) => get(path)
