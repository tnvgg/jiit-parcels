'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { PickupRequest } from '@/types/database'

export default function MyOrdersPage() {
  const router = useRouter()
  
  const [requests, setRequests] = useState<PickupRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  
  useEffect(() => {
    let isMounted = true

    const timer = setTimeout(() => {
      if (isMounted) setLoading(false)
    }, 4000)

    async function loadOrders() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/login')
          return
        }
        if (isMounted) setUserId(user.id)

        const response = await fetch('/api/my-orders', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        })

        if (response.ok) {
          const data = await response.json()
          if (isMounted && data.orders) setRequests(data.orders)
        }
      } catch (err) {
        console.error(err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    
    loadOrders()
    return () => { isMounted = false; clearTimeout(timer) }
  }, [router]) 

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    )
  }

  const sections = [
    { title: 'Your requests', empty: "You haven't requested anything yet.", items: requests.filter(r => r.requester_id === userId), earning: false },
    { title: 'Your pickups', empty: "You haven't picked anything up yet.", items: requests.filter(r => r.accepted_by === userId), earning: true },
  ]

  return (
    <div className="max-w-xl mx-auto px-4 py-6 min-h-screen">
      <button onClick={() => router.push('/')} className="text-sm text-neutral-300 hover:text-white mb-4">← Back</button>
      <h1 className="text-2xl font-bold mb-6">Your activity</h1>

      {sections.map(({ title, empty, items, earning }) => (
        <section key={title} className="mb-10">
          <h2 className="text-lg font-bold mb-3">{title}</h2>
          {items.length === 0 ? (
            <p className="text-neutral-400">{empty}</p>
          ) : (
            <div className="space-y-3">
              {items.map(req => (
                <div key={req.id} className="slip">
                  <div className="flex justify-between items-center gap-3 px-5 py-3 text-lg font-bold">
                    <span>Gate {req.gate_number}</span>
                    <ArrowRight className="w-5 h-5 shrink-0" aria-label="to" />
                    <span>{req.hostel}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 px-5 py-3 border-t border-black text-sm">
                    <span className="capitalize">{req.order_type}</span>
                    <span className="text-center capitalize">{req.status}</span>
                    <span className="text-right font-bold">{earning ? '+' : ''}₹{req.price}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
