"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function CreateTournament() {
  const router = useRouter()
  
  // Step Tracking
  const [step, setStep] = useState(1) // 1 = Form, 2 = Preview
  const [loading, setLoading] = useState(false)

  // Form Data
  const [tournamentName, setTournamentName] = useState('Champions Rush Cup')
  const [organizerName, setOrganizerName] = useState('')
  const [teams, setTeams] = useState(Array(12).fill(''))
  
  // Error message state
  const [showRushError, setShowRushError] = useState(false)

  const handleTeamChange = (index: number, value: string) => {
    const newTeams = [...teams]
    newTeams[index] = value
    setTeams(newTeams)
  }

  // Go to Preview
  const handleNext = () => {
    if (!tournamentName.trim() || !organizerName.trim()) {
      alert("Tournament Name and Organizer Name are required!")
      return
    }
    if (teams.some(team => team.trim() === '')) {
      alert("Please enter all 12 team names!")
      return
    }
    setStep(2)
  }

  // Final Save to Database
  const startChampionsRush = async () => {
    setLoading(true)
    try {
      // ==========================================
      // NEW FIX: Pehle check karo user logged in hai ya nahi
      // ==========================================
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        alert("Bhai, tournament banane ke liye pehle login karna padega!")
        setLoading(false)
        router.push('/login') // Seedha login page pe bhej do
        return
      }

      const { data: tourney, error: tourneyError } = await supabase
        .from('tournaments')
        .insert({ 
          name: tournamentName, 
          organizer_name: organizerName,
          format: 'champions_rush', 
          status: 'upcoming',
          user_id: session.user.id // <-- YE LINE ADD HUI HAI! (Tournament ab aapke naam par save hoga)
        })
        .select()
        .single()
      if (tourneyError) throw tourneyError

      const teamsData = teams.map((name, i) => ({ tournament_id: tourney.id, name, entry_order: i + 1 }))
      const { data: insertedTeams, error: teamsError } = await supabase.from('teams').insert(teamsData).select()
      if (teamsError) throw teamsError

      const matchesData = Array.from({ length: 10 }).map((_, i) => ({ tournament_id: tourney.id, match_number: i + 1 }))
      const { data: insertedMatches, error: matchesError } = await supabase.from('matches').insert(matchesData).select()
      if (matchesError) throw matchesError

      const entries = []
      if (insertedMatches && insertedTeams) {
        for (const match of insertedMatches) {
          for (const team of insertedTeams) {
            entries.push({
              match_id: match.id,
              team_id: team.id,
              points_before_match: 0,
              is_rush_active: false,
              is_booyah: false
            })
          }
        }
      }
      const { error: entriesError } = await supabase.from('match_entries').insert(entries)
      if (entriesError) throw entriesError

      router.push(`/tournament/${tourney.id}`)
    } catch (err: any) {
      alert("Error: " + err.message)
      setLoading(false)
    } 
  }

  // ==========================================
  // STEP 1 UI: INPUT FORM 
  // ==========================================
  if (step === 1) {
    return (
      <div className="min-h-screen bg-[#121212] text-white p-4 md:p-8 flex justify-center items-center font-sans">
        <style dangerouslySetInnerHTML={{__html: `
          .custom-scrollbar::-webkit-scrollbar { width: 8px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 9999px; }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #6b7280; }
        `}} />
        
        <div className="w-full max-w-5xl bg-[#18181b] rounded-xl border border-[#27272a] shadow-2xl overflow-hidden flex flex-col">
          <div className="flex flex-col md:flex-row p-6 md:p-10 gap-10">
            {/* Left Column: Details */}
            <div className="flex-1 space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-orange-500 mb-1">Tournament Details</h2>
                <p className="text-gray-400 text-sm">Enter the basic details of your tournament.</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[11px] text-gray-500 uppercase tracking-widest mb-2 font-semibold">Tournament Name</label>
                  <input type="text" value={tournamentName} onChange={(e) => setTournamentName(e.target.value)} className="w-full bg-[#27272a] border border-[#3f3f46] rounded-md py-3 px-4 text-sm focus:outline-none focus:border-orange-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-500 uppercase tracking-widest mb-2 font-semibold">Organizer Name</label>
                  <input type="text" placeholder="e.g. Esports India" value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} className="w-full bg-[#27272a] border border-[#3f3f46] rounded-md py-3 px-4 text-sm focus:outline-none focus:border-orange-500 transition-colors" />
                </div>

                <div className="flex items-start gap-3 pt-2">
                  <div className="flex items-center h-5">
                    <input type="checkbox" checked={true} onChange={() => setShowRushError(true)} className="w-5 h-5 appearance-none bg-[#27272a] border border-[#3f3f46] rounded flex items-center justify-center checked:bg-orange-500 checked:border-orange-500 cursor-pointer relative after:content-[''] after:absolute after:hidden checked:after:block after:w-1.5 after:h-2.5 after:border-r-2 after:border-b-2 after:border-white after:rotate-45 after:-mt-1" />
                  </div>
                  <div className="flex-1">
                    <label className="font-semibold text-sm tracking-wider uppercase">Champions Rush</label>
                    <p className="text-xs text-gray-500 mt-1">Tick if this is a Champions Rush tournament.</p>
                    {showRushError && (
                      <p className="text-red-500 text-xs mt-2 font-medium bg-red-500/10 p-2 rounded border border-red-500/20">
                        This type is only made for Champions rush. If you don't want Champions Rush then choose other type of tournament.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden md:block w-px bg-[#27272a]"></div>

            {/* Right Column: Teams */}
            <div className="flex-1 flex flex-col h-[450px]">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-orange-500 mb-1">Team Names</h2>
                <p className="text-gray-400 text-sm">Enter the names of all 12 teams.</p>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-3 space-y-3">
                {teams.map((team, index) => (
                  <div key={index} className="flex items-center gap-4">
                    <span className="text-gray-500 w-4 text-right text-sm">{index + 1}.</span>
                    <input type="text" value={team} onChange={(e) => handleTeamChange(index, e.target.value)} placeholder={`Team ${index + 1}`} className="w-full bg-[#27272a] border border-[#3f3f46] rounded-md py-3 px-4 text-sm focus:outline-none focus:border-orange-500 transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#18181b] border-t border-[#27272a] p-6 flex justify-between items-center">
            <button onClick={() => router.push('/')} className="px-6 py-2.5 bg-transparent border border-[#3f3f46] text-gray-300 rounded-md hover:bg-[#27272a] transition-colors text-sm font-semibold">← Cancel</button>
            <button onClick={handleNext} className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold py-2.5 px-8 rounded-md transition-colors text-sm shadow-md">Next</button>
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // STEP 2 UI: PREVIEW PAGE 
  // ==========================================
  return (
    <div className="min-h-screen bg-[#121212] text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-[#1a1a1a] rounded-xl p-8 border border-gray-800 mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-orange-500 uppercase tracking-wider mb-2">{tournamentName}</h1>
            <div className="flex gap-4 mt-4">
              <span className="bg-green-600/20 text-green-500 px-3 py-1 rounded-full text-sm font-semibold border border-green-700/50">Format: CHAMPIONS RUSH</span>
              <span className="bg-blue-600/20 text-blue-500 px-3 py-1 rounded-full text-sm font-semibold border border-blue-700/50">Organizer: {organizerName}</span>
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800 mb-8">
          <h2 className="text-xl font-bold mb-6 border-b border-gray-700 pb-2">Registered Teams</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team, index) => (
              <div key={index} className="bg-[#242424] p-4 rounded-lg flex items-center gap-4 border border-gray-700">
                <span className="text-orange-500 font-bold text-xl opacity-50 w-6">#{index + 1}</span>
                <span className="font-semibold text-lg">{team || `Team ${index + 1}`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-4 justify-end">
          <button onClick={() => setStep(1)} disabled={loading} className="px-8 py-3 bg-transparent border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors">← Edit Details</button>
          <button onClick={startChampionsRush} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg transition-colors disabled:opacity-50">
            {loading ? "Saving to Database..." : "Confirm & Create Tournament"}
          </button>
        </div>
      </div>
    </div>
  )
}