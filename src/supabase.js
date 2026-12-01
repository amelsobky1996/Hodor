import { createClient } from '@supabase/supabase-js'

// Shared with the Ibnsina CRM project: same users, separate hodor_* tables.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://swooeplsbgedchwqlrgt.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable__ZCXB7B3NF_eBrGq2O8wDw_mbveOB6v'

export const supabase = createClient(url, key, {
  auth: { storageKey: 'hodor-auth' },
})

export const EMAIL_DOMAIN = 'ibnsina-crm.local'

// Today's date in Cairo, as YYYY-MM-DD
export const cairoToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())

export async function callAdminUsers(body) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error || msg } catch { /* keep msg */ }
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return data
}
