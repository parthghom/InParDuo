"use client"
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useState, useEffect, useRef } from 'react'
import { LayoutDashboard, PlusSquare, Settings, Menu, LogOut, UserCircle, Coins } from 'lucide-react'

export default function Sidebar({ isOpen, setIsOpen }: { isOpen: boolean, setIsOpen: (v: boolean) => void }) {
  const pathname = usePathname()
  const router = useRouter()
  
  const [profileOpen, setProfileOpen] = useState(false)

  // Refs
  const sidebarRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const hamburgerRef = useRef<HTMLButtonElement>(null)

  // Click Outside Logic
  useEffect(() => {
    function handleClickOutsideSidebar(event: MouseEvent) {
      if (
        isOpen && 
        sidebarRef.current && 
        !sidebarRef.current.contains(event.target as Node) &&
        hamburgerRef.current && 
        !hamburgerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutsideSidebar)
    return () => document.removeEventListener("mousedown", handleClickOutsideSidebar)
  }, [isOpen])

  useEffect(() => {
    function handleClickOutsideProfile(event: MouseEvent) {
      if (profileOpen && profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutsideProfile)
    return () => document.removeEventListener("mousedown", handleClickOutsideProfile)
  }, [profileOpen])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  // Short name ki ab zarurat nahi hai, main text hi use hoga
  const navItems = [
    { name: 'Manage Points Table', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Create Points Table', href: '/create-tournament', icon: PlusSquare },
    { name: 'InParKens Shop', href: '/shop', icon: Coins },
  ]

  return (
    <>
      {/* ========================================== */}
      {/* TOP NAVBAR */}
      {/* ========================================== */}
      <nav className="fixed top-0 left-0 w-full h-16 bg-[#111111] border-b border-[#27272a] z-50 flex items-center justify-between px-4 shadow-md">
        <div className="flex items-center gap-4">
          <button
            ref={hamburgerRef}
            onClick={() => setIsOpen(!isOpen)}
            className="text-gray-400 hover:text-cyan-400 p-2 rounded-full hover:bg-cyan-500/10 transition-colors outline-none flex items-center justify-center"
          >
            <Menu size={26} />
          </button>
          <img src="/logo.png" alt="TiBXeN" className="h-20 w-auto object-contain hidden sm:block" />
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 hidden md:block">
          <Link href="/">
            <span className="text-lg font-black tracking-widest uppercase text-gray-400 hover:text-cyan-400 transition-colors cursor-pointer">
              HOME
            </span>
          </Link>
        </div>

        <div className="relative flex items-center h-full ml-auto" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center justify-center text-gray-400 hover:text-cyan-400 transition-colors rounded-full focus:outline-none"
          >
            <UserCircle size={36} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-16 mt-1 w-56 bg-[#18181b] border border-[#27272a] rounded-xl shadow-2xl py-2 z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#27272a] bg-[#111111]">
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">Signed in as</p>
                <p className="font-bold text-cyan-400 text-sm truncate">Tournament Admin</p>
              </div>
              <div className="p-1 space-y-1">
                <button className="w-full text-left px-4 py-2.5 hover:bg-cyan-500/10 hover:text-cyan-400 rounded-lg text-sm font-semibold transition-colors text-gray-300">My Profile</button>
                <button className="w-full text-left px-4 py-2.5 hover:bg-cyan-500/10 hover:text-cyan-400 rounded-lg text-sm font-semibold transition-colors text-gray-300">Account Settings</button>
                <button className="w-full text-left px-4 py-2.5 hover:bg-cyan-500/10 hover:text-cyan-400 rounded-lg text-sm font-semibold transition-colors text-gray-300">Help & Support</button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* ========================================== */}
      {/* SIDEBAR (SLIDING WINDOW EFFECT) */}
      {/* ========================================== */}
      <div
        ref={sidebarRef}
        className={`fixed left-0 top-16 h-[calc(100vh-4rem)] bg-[#111111] border-r border-[#27272a] flex flex-col py-4 z-40 transition-all duration-300 ease-in-out overflow-hidden ${
          isOpen ? 'w-58' : 'w-[76px]'
        }`}
      >
        {/* px-2.5 chhodta hai taaki closed me 56x56 ka perfect square dikhe */}
        <nav className="flex-1 w-full flex flex-col gap-2 px-2.5">
          {navItems.map((item) => {
            const isActive = (pathname.startsWith(item.href) && item.href !== '/') || pathname === item.href

            return (
              <Link key={item.name} href={item.href} onClick={() => setIsOpen(false)}>
                {/* 
                  1. OUTER BOX: Ye sidebar ke sath sath shrink aur expand hoga. 
                     Closed me ye 56px wide hota hai, Open me 236px.
                */}
                <div
                  className={`w-full h-[56px] rounded-xl overflow-hidden transition-all duration-300 ease-in-out ${
                    isActive
                      ? 'bg-cyan-500/10 text-cyan-400'
                      : 'text-gray-400 hover:bg-[#1a1a1a] hover:text-cyan-300'
                  }`}
                >
                  {/* 
                    2. INNER BOX (MAGIC YAHAN HAI): Ye hamesha 236px ka fixed rahega.
                       Iska size kabhi change nahi hoga, isliye icon aur text kabhi jump nahi karenge!
                  */}
                  <div className="flex items-center h-full min-w-[236px] pl-[17px] gap-4">
                    <item.icon size={22} className="shrink-0" />
                    
                    {/* Text transparent ho jayega jab sidebar closed ho */}
                    <span className={`text-[14px] font-bold whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}>
                      {item.name}
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="w-full mt-auto flex flex-col gap-2 px-2.5">
          
          {/* Settings */}
          <div
            onClick={() => {}}
            className="w-full h-[56px] rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ease-in-out text-gray-500 hover:text-cyan-400 hover:bg-[#1a1a1a]"
          >
            <div className="flex items-center h-full min-w-[236px] pl-[17px] gap-4">
              <Settings size={22} className="shrink-0" />
              <span className={`text-[14px] font-bold whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}>
                Settings
              </span>
            </div>
          </div>

          {/* Logout */}
          <div
            onClick={handleLogout}
            className="w-full h-[56px] rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ease-in-out text-red-500 hover:text-red-400 hover:bg-red-500/10"
          >
            <div className="flex items-center h-full min-w-[236px] pl-[17px] gap-4">
              <LogOut size={22} className="shrink-0" />
              <span className={`text-[14px] font-bold whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}>
                Logout
              </span>
            </div>
          </div>
          
        </div>
      </div>
    </>
  )
}