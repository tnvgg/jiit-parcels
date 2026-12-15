'use client'

import { useState } from 'react'

interface ReportModalProps {
  requestId: string
  onClose: () => void
}

export default function ReportModal({ requestId, onClose }: ReportModalProps) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!reason.trim()) return

    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, reason: reason.trim() })
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || 'Failed to submit report')
        setSubmitting(false)
        return
      }

      setSuccess(true)
      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (err: any) {
      setError(`An unexpected error occurred: ${err.message}`)
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="overlay">
        <div className="sheet text-center" role="dialog" aria-modal="true" aria-label="Report sent">
          <h3 className="text-xl font-bold mb-2">Report sent</h3>
          <p className="text-sm text-neutral-600">An admin will review it</p>
        </div>
      </div>
    )
  }

  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Report a problem">
        <h3 className="text-xl font-bold mb-4">Report a problem</h3>

        {error && <p className="alert mb-4" role="alert">{error}</p>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="report-reason" className="field-label">What happened?</label>
          <textarea
            id="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="field mb-5"
            rows={4}
            placeholder="They accepted but never picked it up"
            maxLength={1000}
            required
            disabled={submitting}
          />

          <div className="flex gap-3">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-outline flex-1">Cancel</button>
            <button type="submit" disabled={submitting || !reason.trim()} className="btn flex-1">
              {submitting ? 'Sending...' : 'Send report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
