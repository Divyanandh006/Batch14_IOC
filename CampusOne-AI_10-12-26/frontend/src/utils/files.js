import api from '../services/api.js'

/** Download an authenticated file (resume, material, attachment). */
export async function downloadFile(path, fallbackName = 'download') {
  const res = await api.get(`/files/${path.replace(/^\/+/, '')}`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = fallbackName
  a.click()
  URL.revokeObjectURL(url)
}

/** Open a file inline (PDF viewer etc.) in a new tab via blob. */
export async function openFile(path) {
  const res = await api.get(`/files/${path.replace(/^\/+/, '')}`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  window.open(url, '_blank')
}
