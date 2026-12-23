"use client"
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Sidebar from './Sidebar'

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  // null = still checking
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null)
  const pathname = usePathname()
  const router = useRouter()

  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(pathname)
  const isResetPage = pathname === '/reset-password'
  const isSharedView = pathname.startsWith('/view/') // public read-only link

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setLoggedIn(!!session))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (loggedIn === false && !isAuthPage && !isSharedView && !isResetPage) router.replace('/login')
    if (loggedIn === true && isAuthPage) router.replace('/dashboard')
  }, [loggedIn, isAuthPage, isSharedView, isResetPage, router])

  // Login, register, and the shared view for guests have no sidebar
  if (isResetPage || (isAuthPage && loggedIn !== true) || (isSharedView && loggedIn !== true)) {
    return <div className="bg-[#0a0a0a] text-white min-h-screen">{children}</div>
  }

  if (!loggedIn || isAuthPage) {
    return (
      <div className="bg-[#0a0a0a] min-h-screen flex items-center justify-center">
        <p className="text-orange-500 font-bold animate-pulse">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex bg-[#0a0a0a] text-white min-h-screen">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className={`flex-1 transition-all duration-300 pt-16 ${isSidebarOpen ? 'ml-56' : 'ml-[56px]'}`}>
        {children}
      </main>
    </div>
  )
}
