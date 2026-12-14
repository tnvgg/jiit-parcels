import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function GET() {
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

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('phone_encrypted')
      .eq('id', user.id)
      .maybeSingle()

    return NextResponse.json({ hasPhone: Boolean(profile?.phone_encrypted) })
  } catch (error) {
    console.error('Has phone error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
