import { create } from 'zustand'
import api from '../api/client'

export const useAuth = create((set) => ({
  token: localStorage.getItem('eris_token'),
  username: localStorage.getItem('eris_username'),

  login: async (username, password) => {
    const form = new URLSearchParams()
    form.append('username', username)
    form.append('password', password)
    const { data } = await api.post('/auth/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    localStorage.setItem('eris_token', data.access_token)
    localStorage.setItem('eris_username', username)
    set({ token: data.access_token, username })
  },

  logout: () => {
    localStorage.removeItem('eris_token')
    localStorage.removeItem('eris_username')
    set({ token: null, username: null })
  },
}))
