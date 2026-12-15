import axios from 'axios'
import api from './api/client'

const FLAG = 'al_acces'

export function isUnlocked() {
  try {
    return sessionStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}

export function unlock() {
  try {
    sessionStorage.setItem(FLAG, '1')
  } catch {
    return
  }
}

export function extractKey(text: string): string | null {
  try {
    const key = new URL(text).searchParams.get('k')
    return key && key.length > 0 ? key : null
  } catch {
    return null
  }
}

export async function verifyKey(cle: string): Promise<'ok' | 'invalid' | 'network'> {
  try {
    await api.post('/auth/acces', { cle })
    return 'ok'
  } catch (e) {
    return axios.isAxiosError(e) && e.response?.status === 401 ? 'invalid' : 'network'
  }
}

export async function renewSession() {
  if (!localStorage.getItem('token')) return
  try {
    const { data } = await api.get<{ access_token: string; role: string; cycle: string | null; site?: string | null }>('/auth/session')
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('role', data.role)
    localStorage.setItem('cycle', data.cycle ?? '')
    localStorage.setItem('site', data.site ?? '')
  } catch {
    return
  }
}
