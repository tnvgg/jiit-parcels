'use client'

import { useState, useEffect } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import { PickupRequest } from '@/types/database'
import Logo from './Logo'

interface AcceptModalProps {
  request: PickupRequest
  currentUserId: string
  onClose: () => void
  onSuccess: () => void
}

export default function AcceptModal({ request, currentUserId, onClose, onSuccess }: AcceptModalProps) {
  const [accepting, setAccepting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [hasSavedPhone, setHasSavedPhone] = useState(false)
  const [changingPhone, setChangingPhone] = useState(false)
  const usingSavedPhone = hasSavedPhone && !changingPhone
  
  const [acceptedData, setAcceptedData] = useState<{
    requesterName: string
    requesterPhone: string
  } | null>(null)

  useEffect(() => {
  async function fetchUserPhone() {
    try {
      const res = await fetch('/api/has-phone')
      const data = res.ok ? await res.json() : null
      setHasSavedPhone(Boolean(data?.hasPhone))
    } catch (err) {
      console.error('Error fetching phone:', err)
    } finally {
      setLoadingProfile(false)
    }
  }
  fetchUserPhone()
}, [currentUserId])

  async function handleAccept() {
    if (!usingSavedPhone && (!phoneNumber || phoneNumber.length !== 10)) {
      setError('Please enter a valid 10-digit phone number to accept')
      return
    }

    setAccepting(true)
    setError(null)

    try {
      const response = await fetch('/api/accept-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          usingSavedPhone
            ? { requestId: request.id }
            : { requestId: request.id, phone: phoneNumber }
        )
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to accept request')
      }

      setAcceptedData({
        requesterName: data.requesterName || 'Unknown',
        requesterPhone: data.requesterPhone || 'Not provided'
      })
      setSuccess(true)
      
    } catch (err: any) {
      console.error('Accept error:', err)
      setError(err.message || 'Network error. Please try again.')
      setAccepting(false)
    }
  }

  function handleCloseSuccess() {
    onSuccess()
    onClose()
  }

  if (success && acceptedData) {
    const hasPhone = acceptedData.requesterPhone !== 'Not provided'
    return (
      <div className="overlay">
        <div className="sheet text-center" role="dialog" aria-modal="true" aria-label="Request accepted">
          <Logo className="w-20 h-20 mx-auto mb-3" />
          <h3 className="text-2xl font-bold mb-1">It&apos;s yours to carry</h3>
          <p className="text-sm text-neutral-600 mb-6">Let {acceptedData.requesterName} know you&apos;re on it</p>

          {hasPhone ? (
            <a href={`tel:${acceptedData.requesterPhone}`} className="btn w-full py-3 text-base">
              <Phone className="w-4 h-4" aria-hidden="true" /> Call {acceptedData.requesterPhone}
            </a>
          ) : (
            <p className="alert">Their phone number isn&apos;t available</p>
          )}

          <button onClick={handleCloseSuccess} className="btn-outline w-full mt-3">Done</button>
        </div>
      </div>
    )
  }

  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Accept request">
        <h3 className="text-xl font-bold mb-4">Accept this pickup?</h3>

        <div className="border border-black rounded mb-6">
          <div className="flex justify-between items-center gap-3 px-4 py-3 text-xl font-bold">
            <span>Gate {request.gate_number}</span>
            <ArrowRight className="w-5 h-5 shrink-0" aria-label="to" />
            <span>{request.hostel}</span>
          </div>
          <div className="flex justify-between px-4 py-3 border-t border-black text-sm">
            <span className="capitalize">{request.order_type}</span>
            <span>You earn <strong>₹{request.price}</strong></span>
          </div>
        </div>

        <div className="mb-6">
          <p className="field-label">Your phone number</p>
          {loadingProfile ? (
            <div className="h-11 w-full bg-neutral-200 animate-pulse rounded"></div>
          ) : usingSavedPhone ? (
            <div className="flex items-center justify-between text-sm">
              <span>Using your saved number</span>
              <button type="button" onClick={() => setChangingPhone(true)} className="font-semibold underline underline-offset-4">
                change
              </button>
            </div>
          ) : (
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600">+91</span>
              <input
                type="tel"
                aria-label="Your phone number"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                  if (error) setError(null)
                }}
                placeholder="9876543210"
                className="field pl-12"
                maxLength={10}
                autoFocus={!phoneNumber}
              />
            </div>
          )}
          <p className="text-xs text-neutral-600 mt-2">The requester will use this to call you. It&apos;s saved for next time.</p>
        </div>

        {error && <p className="alert mb-4" role="alert">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={accepting} className="btn-outline flex-1">Cancel</button>
          <button
            onClick={handleAccept}
            disabled={accepting || loadingProfile || (!usingSavedPhone && phoneNumber.length !== 10)}
            className="btn flex-1"
          >
            {accepting ? 'Accepting...' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  )
}
