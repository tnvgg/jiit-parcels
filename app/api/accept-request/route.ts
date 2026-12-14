import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { decryptPhone, encryptPhone } from '@/lib/crypto'
import { sendAcceptanceEmail } from '@/lib/email'
import { validatePhone } from '@/lib/sanitize'

export async function POST(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }

    const body = await request.json()
    const { requestId, phone } = body

    if (!requestId) {
      return NextResponse.json({ error: 'Request ID is required' }, { status: 400 })
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    if (phone) {
      if (!validatePhone(phone)) {
        return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 })
      }
      const phoneEncrypted = encryptPhone(phone.replace(/\s+/g, ''))
      await supabaseAdmin
        .from('profiles')
        .update({ phone_encrypted: phoneEncrypted })
        .eq('id', user.id)
    }

    const { data: accepterProfile, error: accepterError } = await supabaseAdmin
      .from('profiles')
      .select('banned, name, phone_encrypted')
      .eq('id', user.id) 
      .single()

    if (accepterError || !accepterProfile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (accepterProfile.banned) {
      return NextResponse.json({ error: 'You are banned.' }, { status: 403 })
    }

    // With no phone in the body, the saved number is used.
    if (!accepterProfile.phone_encrypted) {
      return NextResponse.json({ error: 'Please enter your phone number to accept' }, { status: 400 })
    }

    const { data: pickupRequest, error: requestError } = await supabaseAdmin
      .from('pickup_requests')
      .select(`
        *,
        requester:profiles!requester_id (
          name,
          email,
          phone_encrypted
        )
      `)
      .eq('id', requestId)
      .single()

    if (requestError || !pickupRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    if (pickupRequest.status !== 'waiting') {
      return NextResponse.json({ error: 'Already accepted' }, { status: 409 })
    }
    
    if (pickupRequest.requester_id === user.id) {
      return NextResponse.json({ error: 'You cannot accept your own request' }, { status: 400 })
    }

    // Only succeeds if the request is still waiting, so two people can't
    // accept the same request.
    const { data: acceptedRows, error: updateError } = await supabaseAdmin
      .from('pickup_requests')
      .update({
        status: 'accepted',
        accepted_by: user.id 
      })
      .eq('id', requestId)
      .eq('status', 'waiting')
      .select()

    if (updateError) throw updateError

    if (!acceptedRows || acceptedRows.length === 0) {
      return NextResponse.json({ error: 'Already accepted' }, { status: 409 })
    }

    // decryptPhone returns null if a stored value can't be decrypted
    const requesterPhone: string | null = pickupRequest.requester?.phone_encrypted
      ? decryptPhone(pickupRequest.requester.phone_encrypted)
      : null

    const accepterPhone: string | null = accepterProfile.phone_encrypted
      ? decryptPhone(accepterProfile.phone_encrypted)
      : null

    try {
      await sendAcceptanceEmail({
        to: pickupRequest.requester.email,
        requesterName: pickupRequest.requester.name,
        acceptorName: accepterProfile.name,
        acceptorPhone: accepterPhone ?? 'Not provided',
        requestDetails: {
          orderType: pickupRequest.order_type,
          hostel: pickupRequest.hostel,
          gate: pickupRequest.gate_number,
          price: pickupRequest.price,
          requestId: pickupRequest.id
        }
      })
    } catch (emailError) {
      console.error('Email failed to send, but request accepted:', emailError)
    }

    return NextResponse.json({ 
      success: true,
      requesterName: pickupRequest.requester.name,
      requesterPhone: requesterPhone ?? null,
      accepterName: accepterProfile.name,
      accepterPhone: accepterPhone ?? null
    })
  } catch (error: any) {
    console.error('Accept request error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}