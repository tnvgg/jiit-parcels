'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Hostel, HOSTELS } from '@/types/database'
import Logo from '@/components/Logo'

export default function SetupProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  
  const [phone, setPhone] = useState('')
  const [hostel, setHostel] = useState<Hostel>('ABB3')
  const [gender, setGender] = useState('')

  useEffect(() => { checkAuth() }, [])

  async function checkAuth() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { data: profile } = await supabase.from('profiles').select('hostel').eq('id', user.id).single()
    const phoneStatus = await fetch('/api/has-phone').then(r => (r.ok ? r.json() : null)).catch(() => null)
    if (phoneStatus?.hasPhone && profile?.hostel) {
      router.push('/')
      return
    }
    setUserId(user.id)
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return
    setSubmitting(true)

    try {
      const response = await fetch('/api/setup-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, hostel, gender: gender || null })
      })
      if (!response.ok) throw new Error('Failed')
      router.push('/')
    } catch (err) {
      console.error(err)
      setSubmitting(false)
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="spinner"></div></div>

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-sm w-full">
        <Logo className="w-20 h-20 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-center mb-6">Set up your profile</h1>
        <form onSubmit={handleSubmit} className="slip p-6 space-y-5">
          <div>
            <label htmlFor="hostel" className="field-label">Hostel</label>
            <select id="hostel" value={hostel} onChange={(e) => setHostel(e.target.value as Hostel)} className="field">
              {HOSTELS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="phone" className="field-label">Phone number</label>
            <input id="phone" type="tel" value={phone} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); if (v.length <= 10) setPhone(v) }} className="field" placeholder="9876543210" required />
            <p className="text-xs text-neutral-600 mt-2">Only shared with the person you&apos;re matched with.</p>
          </div>
          <button type="submit" disabled={submitting} className="btn w-full py-3">
            {submitting ? 'Saving...' : 'Save and continue'}
          </button>
        </form>
      </div>
    </div>
  )
}
