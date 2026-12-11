import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  // Staff cross-department access: attach the selected department to every
  // /staff API call. The backend re-validates it against DB access records,
  // so a stale/forged value simply yields 403.
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    const deptId = localStorage.getItem('staffDeptId')
    if (user?.role === 'STAFF' && deptId && config.url?.startsWith('/staff')
        && !config.url.includes('departmentId')) {
      config.params = { ...(config.params || {}), departmentId: deptId }
    }
  } catch { /* ignore */ }
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry && !original.url.includes('/auth/')) {
      original._retry = true
      const refreshToken = localStorage.getItem('refreshToken')
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken })
          localStorage.setItem('accessToken', data.accessToken)
          localStorage.setItem('refreshToken', data.refreshToken)
          localStorage.setItem('user', JSON.stringify(data.user))
          original.headers.Authorization = `Bearer ${data.accessToken}`
          return api(original)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      } else {
        localStorage.clear()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export default api
