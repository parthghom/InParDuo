"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Trophy, ChevronRight } from 'lucide-react'

export default function Dashboard() {
  const [tournaments, setTournaments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // 1. useEffect ekdum top level par hona chahiye, kisi aur function ke andar nahi
  useEffect(() => {
    checkUserAndFetch()
  }, [])

  // 2. Fetch function alag se define karo
  async function checkUserAndFetch() {
    // Check if user is logged in
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      window.location.href = '/login' // Redirect to login if not logged in
      return
    }

    // Fetch ONLY this user's tournaments
    const { data, error } = await supabase
      .from('tournaments')
      .select('*')
      .eq('user_id', session.user.id) 
      .order('created_at', { ascending: false })
      
    if (data) setTournaments(data)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-xl animate-pulse text-orange-500 font-bold">Loading Dashboard...</p>
      </div>
    )
  }

  return (
    <div className="p-8 md:p-12 max-w-[1400px] mx-auto">
      
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-widest italic mb-2">Saved PTs</h1>
          <p className="text-gray-400 font-medium">Manage and resume your recent tournaments</p>
        </div>
        
        <Link href="/">
          <button className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-6 rounded-lg transition-colors shadow-lg shadow-orange-500/20 whitespace-nowrap">
            + CREATE NEW
          </button>
        </Link>
      </div>

      {tournaments.length === 0 ? (
        <div className="bg-[#111111] border border-[#27272a] rounded-xl p-12 text-center">
          <Trophy className="text-gray-600 mx-auto mb-4" size={48} />
          <h3 className="text-xl font-bold text-gray-300 mb-2">No Tournaments Found</h3>
          <p className="text-gray-500 mb-6">You haven't created any points table yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((tourney) => (
            <Link href={`/tournament/${tourney.id}`} key={tourney.id}>
              <div className="bg-[#111111] border border-[#27272a] hover:border-orange-500/50 rounded-xl p-6 transition-all hover:bg-[#151515] hover:-translate-y-1 group cursor-pointer shadow-lg">
                
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-orange-500/10 text-orange-500 p-2 rounded-lg">
                    <Trophy size={24} />
                  </div>
                  <span className="text-xs font-bold text-gray-500 bg-[#1a1a1a] px-2 py-1 rounded">
                    {new Date(tourney.created_at).toLocaleDateString()}
                  </span>
                </div>
                
                <h2 className="text-2xl font-black italic text-gray-200 uppercase truncate mb-1 group-hover:text-white transition-colors">
                  {tourney.name}
                </h2>
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-6">
                  ORG: {tourney.organizer_name}
                </p>
                
                <div className="flex items-center justify-between pt-4 border-t border-[#27272a]/50">
                  <span className="text-sm font-bold text-orange-500">OPEN DASHBOARD</span>
                  <ChevronRight size={18} className="text-orange-500 group-hover:translate-x-1 transition-transform" />
                </div>
                
              </div>
            </Link>
          ))}
        </div>
      )}

    </div>
  )
}