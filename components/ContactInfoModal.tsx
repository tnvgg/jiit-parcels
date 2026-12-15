'use client'

import { Phone } from 'lucide-react'
import { Profile } from '@/types/database'

interface ContactInfoModalProps {
  user: Profile
  role: 'requester' | 'accepter'
  phone?: string
  onClose: () => void
}

export default function ContactInfoModal({ user, role, phone, onClose }: ContactInfoModalProps) {
  const displayPhone = phone || 'Not provided'
  
  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Contact details">
        <p className="text-sm text-neutral-600">{role === 'requester' ? 'Requester' : 'Accepter'}</p>
        <h3 className="text-2xl font-bold">{user.name || 'Unknown'}</h3>
        {user.email && <p className="text-sm text-neutral-600 break-all">{user.email}</p>}

        <div className="mt-6">
          {displayPhone !== 'Not provided' ? (
            <a href={`tel:+91${displayPhone}`} className="btn w-full py-3 text-base">
              <Phone className="w-4 h-4" aria-hidden="true" /> Call {displayPhone}
            </a>
          ) : (
            <p className="alert">Phone number not available</p>
          )}
        </div>

        <button onClick={onClose} className="btn-outline w-full mt-3">Close</button>
      </div>
    </div>
  )
}
