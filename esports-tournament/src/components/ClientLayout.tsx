"use client"
import { useState } from 'react'
import Sidebar from './Sidebar'

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  // By default sidebar band (collapsed) rahega taaki table ko full space mile
  const [isSidebarOpen, setIsSidebarOpen] = useState(false) 

  return (
    <div className="flex bg-[#0a0a0a] text-white min-h-screen">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      {/* Jab sidebar khulega, to ye main content ko right side dhakel dega smoothly */}
      <main className={`flex-1 transition-all duration-300 pt-16 ${isSidebarOpen ? 'ml-56' : 'ml-[56px]'}`}>
        {children}
      </main>
    </div>
  )
}