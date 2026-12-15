'use client'

import { useState } from 'react'

interface DeleteModalProps {
  requestId: string
  onClose: () => void
  onSuccess: () => void
}

export default function DeleteModal({ requestId, onClose, onSuccess }: DeleteModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

async function handleDelete() {
  setLoading(true)
  setError('')

  try {
    const res = await fetch('/api/delete-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId })
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      setError(data.error || 'Failed to delete request')
      return
    }

    onSuccess()
    onClose()
  } catch (err: any) {
    setError(err.message || 'Something went wrong')
  } finally {
    setLoading(false)
  }
}


  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Delete request">
        <h2 className="text-xl font-bold mb-2">Delete this request?</h2>
        <p className="text-neutral-600 mb-6">You can&apos;t undo this.</p>

        {error && <p className="alert mb-4" role="alert">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="btn-outline flex-1">Cancel</button>
          <button onClick={handleDelete} disabled={loading} className="btn flex-1">
            {loading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
