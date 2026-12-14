import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function POST(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { requestId } = await request.json()

    if (!requestId || typeof requestId !== 'string') {
      return NextResponse.json({ error: 'Request ID is required' }, { status: 400 })
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data: pickupRequest, error: fetchError } = await supabaseAdmin
      .from('pickup_requests')
      .select('requester_id, status')
      .eq('id', requestId)
      .maybeSingle()

    if (fetchError || !pickupRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    if (pickupRequest.requester_id !== user.id) {
      return NextResponse.json({ error: 'You can only delete your own requests' }, { status: 403 })
    }

    if (pickupRequest.status !== 'waiting') {
      return NextResponse.json({ error: 'Only waiting requests can be deleted' }, { status: 409 })
    }

    // Repeat the owner and status conditions so a request accepted in the
    // meantime is not deleted.
    const { data: deleted, error: deleteError } = await supabaseAdmin
      .from('pickup_requests')
      .delete()
      .eq('id', requestId)
      .eq('requester_id', user.id)
      .eq('status', 'waiting')
      .select('id')

    if (deleteError) throw deleteError

    if (!deleted || deleted.length === 0) {
      return NextResponse.json({ error: 'Only waiting requests can be deleted' }, { status: 409 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete request error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
