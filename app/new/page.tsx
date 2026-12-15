'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import FeeSlider from '@/components/FeeSlider'
import { Hostel, HOSTELS, OrderType, ORDER_TYPES } from '@/types/database'

export default function NewRequestPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [userSession, setUserSession] = useState<any>(null)
  const [hostel, setHostel] = useState<Hostel>('ABB3')
  const [gateNumber, setGateNumber] = useState('')
  const [orderType, setOrderType] = useState<OrderType>('food')
  const [customEta, setCustomEta] = useState('')
  const [paid, setPaid] = useState(false)
  const [phone, setPhone] = useState('')
  const [details, setDetails] = useState('')
  const [price, setPrice] = useState<number>(25)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/login')
          return
        }
        if (isMounted) setUserSession(user)
        const { data: profile } = await supabase
          .from('profiles')
          .select('hostel')
          .eq('id', user.id)
          .single()
        if (isMounted && profile?.hostel) setHostel(profile.hostel)
      } catch (err) {
        console.error(err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => { isMounted = false }
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setErrorMsg(null)
    try {
      if (!userSession) throw new Error("Please log in again")
      const response = await fetch('/api/create-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostel,
          gateNumber,
          orderType,
          eta: customEta || 'Already here',
          paid,
          details,
          price,
          phone
        })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Failed to create request')
      router.push('/')
    } catch (err: any) {
      setErrorMsg(err.message)
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    )
  }

  const choice = "flex-1 text-center px-3 py-2.5 rounded border border-black text-sm font-semibold cursor-pointer transition hover:bg-neutral-100 has-[:checked]:bg-black has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-black has-[:focus-visible]:ring-offset-2"

  return (
    <div className="max-w-xl mx-auto px-4 py-6 min-h-screen">
      <button onClick={() => router.push('/')} className="text-sm text-neutral-300 hover:text-white mb-4">← Back</button>
      <h1 className="text-2xl font-bold mb-5">Request a pickup</h1>

      <form onSubmit={handleSubmit} className="slip p-5 sm:p-6 space-y-6">
        <fieldset>
          <legend className="field-label">Which gate is it at?</legend>
          <div className="flex gap-2">
            {['1', '2', '3'].map((g) => (
              <label key={g} className={`relative ${choice}`}>
                <input type="radio" name="gate" value={g} checked={gateNumber === g} onChange={() => setGateNumber(g)} className="sr-only" required />
                Gate {g}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="hostel" className="field-label">Bring it to</label>
          <select id="hostel" value={hostel} onChange={(e) => setHostel(e.target.value as Hostel)} className="field">
            {HOSTELS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>

        <fieldset>
          <legend className="field-label">What is it?</legend>
          <div className="flex gap-2">
            {ORDER_TYPES.map((t) => (
              <label key={t} className={`relative capitalize ${choice}`}>
                <input type="radio" name="orderType" value={t} checked={orderType === t} onChange={() => setOrderType(t)} className="sr-only" />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="field-label">Have you paid for it?</legend>
          <div className="flex gap-2">
            <label className={`relative ${choice}`}>
              <input type="radio" name="paid" checked={paid} onChange={() => setPaid(true)} className="sr-only" />
              Paid
            </label>
            <label className={`relative ${choice}`}>
              <input type="radio" name="paid" checked={!paid} onChange={() => setPaid(false)} className="sr-only" />
              Unpaid
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="eta" className="field-label">When does it arrive?</label>
          <input id="eta" type="text" value={customEta} onChange={(e) => setCustomEta(e.target.value)} placeholder="10 mins or 5:30 PM" maxLength={50} className="field" />
          <p className="text-xs text-neutral-600 mt-2">Leave it empty if it&apos;s already here.</p>
        </div>

        <div>
          <label htmlFor="phone" className="field-label">Your phone number</label>
          <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" required placeholder="9876543210" />
        </div>

        <div>
          <label htmlFor="details" className="field-label">Anything else? <span className="font-normal text-neutral-600">(optional)</span></label>
          <textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} className="field resize-y" placeholder="Small brown box, name on it is Riya" />
        </div>

        <FeeSlider initialValue={25} onChange={setPrice} />

        {errorMsg && <p className="alert" role="alert">{errorMsg}</p>}

        <button type="submit" disabled={submitting} className="btn w-full py-3 text-base">
          {submitting ? 'Posting...' : 'Post request'}
        </button>
      </form>
    </div>
  )
}
