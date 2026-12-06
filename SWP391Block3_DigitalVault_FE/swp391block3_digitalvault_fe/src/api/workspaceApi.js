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

export async function download(path, fileName) {
  const { data } = await axiosClient.get(path, { responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || 'tai-lieu'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
