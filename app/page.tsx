'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import PickupCard from '@/components/PickupCard'
import Logo from '@/components/Logo'
import { PickupRequest, Hostel, HOSTELS } from '@/types/database'

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL

export default function HomePage() {
  const router = useRouter()
  const [requests, setRequests] = useState<PickupRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [isBanned, setIsBanned] = useState(false)
  const [showAdminBtn, setShowAdminBtn] = useState(false)

  const [hostelFilter, setHostelFilter] = useState<Hostel | ''>('')
  const [gateFilter, setGateFilter] = useState<string>('')

  useEffect(() => {
    async function checkUser() {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.replace('/login')
        return
      }
      
      const user = session.user
      setCurrentUserId(user.id)

      if (ADMIN_EMAIL && user.email === ADMIN_EMAIL) {
        setShowAdminBtn(true)
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('banned')
        .eq('id', user.id)
        .single()

      if (profile) setIsBanned(profile.banned)
      
      setCheckingAuth(false)
    }

    checkUser()
  }, [router])

  useEffect(() => {
    if (!checkingAuth && currentUserId) {
      fetchData()

      const channel = supabase
        .channel('pickup_requests_home')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'pickup_requests' 
        }, () => {
          fetchData()
        })
        .subscribe()

      return () => { supabase.removeChannel(channel) }
    }

  }, [hostelFilter, gateFilter, checkingAuth, currentUserId])

  async function fetchData() {
    setLoading(true)

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()

    let query = supabase
      .from('pickup_requests')
      .select(`
        id, requester_id, hostel, gate_number, order_type, eta, paid, details,
        price, status, accepted_by, created_at,
        requester:public_profiles!pickup_requests_requester_id_fkey(id, name, hostel),
        accepter:public_profiles!pickup_requests_accepted_by_fkey(id, name, hostel)
      `)
      .eq('status', 'waiting')
      .gte('created_at', twoHoursAgo)
      .order('price', { ascending: false })

    if (hostelFilter) query = query.eq('hostel', hostelFilter)
    if (gateFilter) query = query.eq('gate_number', gateFilter)

    const { data, error } = await query

    if (error) {
      console.error('Error fetching requests:', error)
      setRequests([])
    } else {
      const validRequests = (data || []).filter(
        (req: any) => req.requester !== null
      ) as unknown as PickupRequest[]
      setRequests(validRequests)
    }

    setLoading(false)
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    )
  }

  const filterClass = "w-full bg-black text-white border border-neutral-600 rounded px-3 py-2.5 text-sm focus:outline-none focus:border-white"

  return (
    <div className="min-h-screen p-4 flex flex-col">
      <div className="max-w-xl mx-auto space-y-5 w-full flex-1">
        <header className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <div className="flex items-center gap-2">
            <Logo />
            <h1 className="text-xl font-bold tracking-tight whitespace-nowrap">JIIT Parcels</h1>
          </div>
          <div className="flex gap-2 items-center">
            {showAdminBtn && (
              <button onClick={() => router.push('/admin')} className="btn-dark">Admin</button>
            )}
            <button onClick={() => router.push('/my-orders')} className="btn-dark">Activity</button>
            <button onClick={() => router.push('/new')} className="btn-light">Request</button>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <select
            aria-label="Filter by gate"
            value={gateFilter}
            onChange={(e) => setGateFilter(e.target.value)}
            className={filterClass}
          >
            <option value="">All gates</option>
            <option value="1">Gate 1</option>
            <option value="2">Gate 2</option>
            <option value="3">Gate 3</option>
          </select>
          <select
            aria-label="Filter by hostel"
            value={hostelFilter}
            onChange={(e) => setHostelFilter(e.target.value as Hostel | '')}
            className={filterClass}
          >
            <option value="">All hostels</option>
            {HOSTELS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-20 text-neutral-400">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="text-center py-16">
            <Logo className="w-24 h-24 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">No parcels waiting</h2>
            <p className="text-neutral-400 max-w-xs mx-auto mb-6">
              {hostelFilter || gateFilter
                ? 'Nothing matches these filters.'
                : 'Requests disappear after 2 hours. Got something at the gate?'}
            </p>
            {hostelFilter || gateFilter ? (
              <button onClick={() => { setHostelFilter(''); setGateFilter('') }} className="btn-light">
                Clear filters
              </button>
            ) : (
              <button onClick={() => router.push('/new')} className="btn-light">Request a pickup</button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <PickupCard
                key={req.id}
                request={req}
                currentUserId={currentUserId}
                isBanned={isBanned}
                onUpdate={fetchData}
              />
            ))}
          </div>
        )}
      </div>
      <footer className="pt-12 pb-6 text-center text-neutral-400 text-sm">
        built by{' '}
        <a
          href="https://github.com/tnvgg/jiit-parcels"
          target="_blank"
          rel="noopener noreferrer"
          className="text-white underline underline-offset-4"
        >
          tanvisha
        </a>
      </footer>
    </div>
  )
}
