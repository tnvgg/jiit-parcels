import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { decryptPhone } from '@/lib/crypto'

export async function GET(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data: requests, error } = await supabaseAdmin
      .from('pickup_requests')
      .select(`
        *,
        requester:profiles!requester_id(id, name, email, phone_encrypted, hostel, gender),
        accepter:profiles!accepted_by(id, name, email, phone_encrypted, hostel, gender)
      `)
      .or(`requester_id.eq.${user.id},accepted_by.eq.${user.id}`)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    const requestsWithDecryptedPhones = requests?.map((req: any) => {
      const isRequester = req.requester_id === user.id
      const isAccepter = req.accepted_by === user.id
      const isMatched = req.status === 'accepted'

      // decryptPhone returns null when a value can't be decrypted
      const revealPhone = (profile: { phone_encrypted?: string | null }, allowed: boolean): string | null =>
        allowed && profile.phone_encrypted ? decryptPhone(profile.phone_encrypted) : null

      // never send phone_encrypted to the browser
      const publicFields = (profile: Record<string, unknown>) => {
        const copy = { ...profile }
        delete copy.phone_encrypted
        return copy
      }

      return {
        ...req,
        requester: req.requester ? {
          ...publicFields(req.requester),
          phone: revealPhone(req.requester, isMatched && isAccepter)
        } : null,
        accepter: req.accepter ? {
          ...publicFields(req.accepter),
          phone: revealPhone(req.accepter, isMatched && isRequester)
        } : null
      }
    })

    return NextResponse.json({ orders: requestsWithDecryptedPhones })
  } catch (error: any) {
    console.error("My Orders API Error:", error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}