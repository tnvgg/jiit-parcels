'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    checkExistingAuth()
  }, [])

  async function checkExistingAuth() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      router.push('/')
      return
    }
    setChecking(false)
  }

  async function handleGoogleLogin() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
          hd: 'mail.jiit.ac.in',
        },
      },
    })
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Logo className="w-28 h-28 mx-auto mb-3" />
          <h1 className="text-3xl font-bold tracking-tight">JIIT Parcels</h1>
          <p className="text-neutral-400 mt-2">Someone&apos;s already walking back from the gate. Let them bring your order.</p>
        </div>

        <div className="slip p-6">
          {error && <p className="alert mb-4" role="alert">{error}</p>}
          <button onClick={handleGoogleLogin} disabled={loading} className="btn w-full py-3 text-base">
            {loading ? 'Opening Google...' : 'Continue with Google'}
          </button>
          <p className="text-sm text-neutral-600 text-center mt-4">
            Use your <span className="font-semibold text-black">@mail.jiit.ac.in</span> email
          </p>
        </div>
      </main>

      <footer className="mt-10 text-neutral-400 text-sm">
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
