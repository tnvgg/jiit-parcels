import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import validator from 'validator'
import { sanitizeInput, validatePhone } from '@/lib/sanitize'
import { encryptPhone } from '@/lib/crypto'
import { HOSTELS, ORDER_TYPES } from '@/types/database'

const MAX_ETA_LENGTH = 50

export async function POST(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const body = await request.json()
    const { hostel, gateNumber, orderType, eta, paid, details, price, phone, notificationEmail } = body
    
    if (!phone || !gateNumber || price === undefined || price === null) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!HOSTELS.includes(hostel)) {
      return NextResponse.json({ error: 'Invalid hostel' }, { status: 400 })
    }

    if (!ORDER_TYPES.includes(orderType)) {
      return NextResponse.json({ error: 'Invalid order type' }, { status: 400 })
    }

    if (typeof paid !== 'boolean') {
      return NextResponse.json({ error: 'Invalid payment status' }, { status: 400 })
    }

    if (!Number.isInteger(price) || price < 10 || price > 100) {
      return NextResponse.json({ error: 'Price must be a whole number between 10 and 100' }, { status: 400 })
    }

    if (!validatePhone(phone)) {
      return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 })
    }

    if (typeof notificationEmail !== 'string' || !validator.isEmail(notificationEmail)) {
      return NextResponse.json({ error: 'Invalid notification email' }, { status: 400 })
    }

    const cleanGate = sanitizeInput(gateNumber, 10)
    if (!cleanGate) {
      return NextResponse.json({ error: 'Invalid gate number' }, { status: 400 })
    }

    const cleanEta = sanitizeInput(eta, MAX_ETA_LENGTH) || 'Already here'
    const cleanDetails = sanitizeInput(details)

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('banned, email')
      .eq('id', user.id) 
      .single()
    
    if (profileError || !userProfile) {
      return NextResponse.json({ error: 'User profile not found.' }, { status: 404 })
    }

    if (userProfile.banned) {
      return NextResponse.json({ error: 'You are banned from posting requests.' }, { status: 403 })
    }

    const email = userProfile.email || ''
    if (!email.endsWith('@mail.jiit.ac.in')) {
      return NextResponse.json({ error: 'Only JIIT students can post requests.' }, { status: 403 })
    }

    const phoneEncrypted = encryptPhone(phone.replace(/\s+/g, ''))

    await supabaseAdmin
      .from('profiles')
      .update({ phone_encrypted: phoneEncrypted })
      .eq('id', user.id)

    const { data, error } = await supabaseAdmin
      .from('pickup_requests')
      .insert({
        requester_id: user.id, 
        hostel,
        gate_number: cleanGate,
        order_type: orderType,
        eta: cleanEta,
        paid,
        details: cleanDetails,
        price,
        status: 'waiting',
        notification_email: notificationEmail
      })
      .select()
      .single()
    
    if (error) throw error

    return NextResponse.json({ success: true, request: data })
    
  } catch (error: any) {
    console.error('Create request error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}