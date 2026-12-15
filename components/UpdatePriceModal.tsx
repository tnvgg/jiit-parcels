'use client'

import { useState } from 'react'

interface UpdatePriceModalProps {
  requestId: string
  currentPrice: number
  onClose: () => void
  onSuccess: () => void
}

export default function UpdatePriceModal({ requestId, currentPrice, onClose, onSuccess }: UpdatePriceModalProps) {
  const [price, setPrice] = useState(currentPrice + 10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleUpdate() {
    if (price <= currentPrice) {
      setError(`Price must be higher than ₹${currentPrice}`)
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/update-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, newPrice: price })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to update price')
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
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Raise price">
        <h2 className="text-xl font-bold mb-1">Raise the price</h2>
        <p className="text-sm text-neutral-600 mb-5">It&apos;s ₹{currentPrice} now. You can only go up.</p>

        <label htmlFor="new-price" className="field-label">New price (₹)</label>
        <input
          id="new-price"
          type="number"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          min={currentPrice + 1}
          max="1000"
          className="field mb-5"
        />

        {error && <p className="alert mb-4" role="alert">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="btn-outline flex-1">Cancel</button>
          <button onClick={handleUpdate} disabled={loading || price <= currentPrice} className="btn flex-1">
            {loading ? 'Saving...' : 'Raise price'}
          </button>
        </div>
      </div>
    </div>
  )
}
