import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { sanitizeInput } from '@/lib/sanitize'

const MAX_REASON_LENGTH = 1000

export async function POST(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { requestId, reason } = await request.json()

    if (!requestId || typeof requestId !== 'string') {
      return NextResponse.json({ error: 'Request ID is required' }, { status: 400 })
    }

    if (typeof reason !== 'string' || !reason.trim()) {
      return NextResponse.json({ error: 'Reason is required' }, { status: 400 })
    }

    if (reason.trim().length > MAX_REASON_LENGTH) {
      return NextResponse.json(
        { error: `Reason must be at most ${MAX_REASON_LENGTH} characters` },
        { status: 400 }
      )
    }

    const cleanReason = sanitizeInput(reason, MAX_REASON_LENGTH)
    if (!cleanReason) {
      return NextResponse.json({ error: 'Reason is required' }, { status: 400 })
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data: pickupRequest, error: fetchError } = await supabaseAdmin
      .from('pickup_requests')
      .select('requester_id, accepted_by')
      .eq('id', requestId)
      .maybeSingle()

    if (fetchError || !pickupRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    if (!pickupRequest.accepted_by) {
      return NextResponse.json({ error: 'This request has not been accepted yet' }, { status: 400 })
    }

    let reportedUserId: string
    if (user.id === pickupRequest.requester_id) {
      reportedUserId = pickupRequest.accepted_by
    } else if (user.id === pickupRequest.accepted_by) {
      reportedUserId = pickupRequest.requester_id
    } else {
      return NextResponse.json({ error: 'You can only report requests you are part of' }, { status: 403 })
    }

    const { data: existing, error: existingError } = await supabaseAdmin
      .from('reports')
      .select('id')
      .eq('request_id', requestId)
      .eq('reporter_id', user.id)
      .limit(1)

    if (existingError) throw existingError

    if (existing && existing.length > 0) {
      return NextResponse.json({ error: 'You have already reported this request' }, { status: 409 })
    }

    const { error: insertError } = await supabaseAdmin
      .from('reports')
      .insert({
        request_id: requestId,
        reporter_id: user.id,
        reported_user_id: reportedUserId,
        reason: cleanReason,
      })

    if (insertError) throw insertError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Report error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
