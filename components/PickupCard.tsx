'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { PickupRequest } from '@/types/database'
import AcceptModal from './AcceptModal'
import ReportModal from './ReportModal'
import ContactInfoModal from './ContactInfoModal'
import DeleteModal from './DeleteModal'
import UpdatePriceModal from './UpdatePriceModal'
import { formatTime } from '@/lib/utils'

interface PickupCardProps {
  request: PickupRequest
  currentUserId: string
  isBanned: boolean
  onUpdate: () => void
}

export default function PickupCard({ request, currentUserId, isBanned, onUpdate }: PickupCardProps) {
  const [showAcceptModal, setShowAcceptModal] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showUpdatePriceModal, setShowUpdatePriceModal] = useState(false)
  
  const isRequester = request.requester_id === currentUserId
  const isAccepter = request.accepted_by === currentUserId
  const isAccepted = request.status === 'accepted'

  return (
    <>
      <article className="slip">
        <div className="flex justify-between items-center gap-3 px-5 py-4 text-2xl font-bold tracking-tight">
          <span>Gate {request.gate_number}</span>
          <ArrowRight className="w-6 h-6 shrink-0" aria-label="to" />
          <span>{request.hostel}</span>
        </div>

        <div className="grid grid-cols-[auto_1fr_auto] gap-4 px-5 py-3 border-y border-black text-sm">
          <span className="capitalize">{request.order_type}</span>
          <span className="text-center break-words min-w-0">{request.eta}</span>
          <span className="text-right">{request.paid ? 'Paid' : 'Unpaid'}</span>
        </div>

        {request.details && (
          <p className="px-5 py-3 border-b border-black text-sm break-words">{request.details}</p>
        )}

        <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-4">
          <div>
            <p className="text-2xl font-bold leading-tight">₹{request.price}</p>
            <p className="text-xs text-neutral-600">{formatTime(request.created_at)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isRequester && isAccepted && request.accepter && (
              <button onClick={() => setShowContactModal(true)} className="btn">View accepter</button>
            )}
            {isAccepter && isAccepted && request.requester && (
              <button onClick={() => setShowContactModal(true)} className="btn">View requester</button>
            )}

            {isRequester ? (
              isAccepted ? (
                <button onClick={() => setShowReportModal(true)} className="btn-outline">Report</button>
              ) : (
                <>
                  <button onClick={() => setShowDeleteModal(true)} className="btn-outline">Delete</button>
                  <button onClick={() => setShowUpdatePriceModal(true)} className="btn">Raise price</button>
                </>
              )
            ) : (
              request.status === 'waiting' && (
                <button onClick={() => setShowAcceptModal(true)} disabled={isBanned} className="btn">
                  {isBanned ? 'Account restricted' : 'Accept'}
                </button>
              )
            )}
          </div>
        </div>
      </article>

      {showAcceptModal && (
        <AcceptModal
          request={request}
          currentUserId={currentUserId}
          onClose={() => setShowAcceptModal(false)}
          onSuccess={onUpdate}
        />
      )}

      {showReportModal && (
        <ReportModal
          requestId={request.id}
          onClose={() => setShowReportModal(false)}
        />
      )}

      {showContactModal && isRequester && request.accepter && (
  <ContactInfoModal
    user={request.accepter}
    role="accepter"
    phone={request.accepter.phone} 
    onClose={() => setShowContactModal(false)}
  />
)}

{showContactModal && isAccepter && request.requester && (
  <ContactInfoModal
    user={request.requester}
    role="requester"
    onClose={() => setShowContactModal(false)}
  />
)}

      {showDeleteModal && (
        <DeleteModal
          requestId={request.id}
          onClose={() => setShowDeleteModal(false)}
          onSuccess={onUpdate}
        />
      )}

      {showUpdatePriceModal && (
        <UpdatePriceModal
          requestId={request.id}
          currentPrice={request.price}
          onClose={() => setShowUpdatePriceModal(false)}
          onSuccess={onUpdate}
        />
      )}
    </>
  )
}