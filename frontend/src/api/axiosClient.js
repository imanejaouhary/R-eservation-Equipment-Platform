
import axios from 'axios'

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach JWT token to every request
axiosClient.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('agriloc_token') ||
    sessionStorage.getItem('agriloc_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('token')

  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default axiosClient
