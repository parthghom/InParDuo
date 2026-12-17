"use client"
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Crown, ChevronLeft, ChevronRight, Save, Map, Share2, Check } from 'lucide-react' 

// CHAMPIONS RUSH POINT THRESHOLD 
const CHAMPIONS_RUSH_THRESHOLD = 90;

// MAP OPTIONS LIST
const MAP_OPTIONS = ['Bermuda', 'Purgatory', 'Kalahari', 'Solara', 'NeXTerra'];

export default function TournamentDashboard() {
  const params = useParams()
  const id = params.id
  
  const [tournament, setTournament] = useState<any>(null)
  const [teams, setTeams] = useState<any[]>([])
  const [matches, setMatches] = useState<any[]>([])
  const [matchEntries, setMatchEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Carousel, Editing & MAP State
  const [currentGameIndex, setCurrentGameIndex] = useState(0)
  const [draftScores, setDraftScores] = useState<any>({})
  
  // Custom Map Dropdown States
  const [selectedMap, setSelectedMap] = useState("Bermuda")
  const [isMapDropdownOpen, setIsMapDropdownOpen] = useState(false)
  const mapDropdownRef = useRef<HTMLDivElement>(null)

  const [isSaving, setIsSaving] = useState(false)
  const [isAddingMatch, setIsAddingMatch] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (mapDropdownRef.current && !mapDropdownRef.current.contains(event.target as Node)) {
        setIsMapDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    fetchData()
  }, [id])

  useEffect(() => {
    if (matches.length > 0 && teams.length > 0 && matchEntries.length > 0) {
      const currentMatch = matches[currentGameIndex]
      const newDraft: any = {}
      teams.forEach(team => {
        const entry = matchEntries.find(e => e.team_id === team.id && e.match_id === currentMatch?.id)
        if (entry) {
          newDraft[team.id] = { kills: entry.kills, placement: entry.placement_points, entry_id: entry.id }
        }
      })
      setDraftScores(newDraft)
      
      // Update map selection based on what's saved in the database for THIS game
      setSelectedMap(currentMatch?.map_name || "Bermuda") 
    }
  }, [currentGameIndex, matches, matchEntries, teams])

  async function fetchData() {
    if (!id) return null;
    
    const { data: tourneyData } = await supabase.from('tournaments').select('*').eq('id', id).single()
    if (tourneyData) setTournament(tourneyData)

    const { data: teamsData } = await supabase.from('teams').select('*').eq('tournament_id', id).order('entry_order', { ascending: true })
    if (teamsData) setTeams(teamsData)
    
    const { data: matchesData } = await supabase.from('matches').select('*').eq('tournament_id', id).order('match_number', { ascending: true })
    if (matchesData) setMatches(matchesData)

    if (matchesData && matchesData.length > 0) {
      const { data: entriesData } = await supabase.from('match_entries').select('*').in('match_id', matchesData.map(m => m.id))
      if (entriesData) setMatchEntries(entriesData)
    }

    setLoading(false)
    return matchesData;
  }

  // ================= GAME STANDINGS LOGIC =================
  const currentMatch = matches[currentGameIndex]
  let displayTeams = teams.map(team => {
    const entry = matchEntries.find(e => e.team_id === team.id && e.match_id === currentMatch?.id)
    return {
      ...team,
      saved_kills: entry?.kills || 0,
      saved_placement: entry?.placement_points || 0,
      saved_total: (entry?.kills || 0) + (entry?.placement_points || 0),
    }
  })
  
  displayTeams.sort((a, b) => {
    if (b.saved_total !== a.saved_total) return b.saved_total - a.saved_total; 
    const aBooyah = a.saved_placement === 12 ? 1 : 0;
    const bBooyah = b.saved_placement === 12 ? 1 : 0;
    if (bBooyah !== aBooyah) return bBooyah - aBooyah; 
    return b.saved_kills - a.saved_kills; 
  })

  // ================= OVERALL STANDINGS & CHAMPIONS RUSH LOGIC =================
  let overallTeamsData = teams.map(team => {
    const teamEntries = matchEntries.filter(e => e.team_id === team.id);
    
    const sortedEntries = teamEntries.sort((a, b) => {
      const matchA = matches.find(m => m.id === a.match_id);
      const matchB = matches.find(m => m.id === b.match_id);
      return (matchA?.match_number || 0) - (matchB?.match_number || 0);
    });

    let runningTotal = 0;
    let isActivated = false;
    let hasWonTournament = false;
    let totalKills = 0;
    let totalPlacement = 0;
    let booyahs = 0;
    let lastMatchPlacementPts = 0;

    sortedEntries.forEach(entry => {
      const matchKills = entry.kills || 0;
      const matchPlacementPts = entry.placement_points || 0;
      const matchTotal = matchKills + matchPlacementPts;
      const isBooyah = matchPlacementPts === 12;

      if (isBooyah) booyahs++;
      totalKills += matchKills;
      totalPlacement += matchPlacementPts;

      if (isActivated && isBooyah) {
        hasWonTournament = true;
      }

      runningTotal += matchTotal;
      lastMatchPlacementPts = matchPlacementPts; 

      if (runningTotal >= CHAMPIONS_RUSH_THRESHOLD) {
        isActivated = true;
      }
    });

    return {
      ...team,
      eliminations: totalKills,
      placementPoints: totalPlacement,
      grandTotal: runningTotal,
      booyahs,
      isActivated,
      hasWonTournament,
      lastMatchPlacementPts
    };
  })
  
  overallTeamsData.sort((a, b) => {
    if (b.grandTotal !== a.grandTotal) return b.grandTotal - a.grandTotal; 
    if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs; 
    if (b.eliminations !== a.eliminations) return b.eliminations - a.eliminations; 
    return b.lastMatchPlacementPts - a.lastMatchPlacementPts; 
  })

  const nextGame = () => { if (currentGameIndex < matches.length - 1) setCurrentGameIndex(prev => prev + 1) }
  const prevGame = () => { if (currentGameIndex > 0) setCurrentGameIndex(prev => prev - 1) }

  const handleScoreChange = (teamId: string, field: 'kills' | 'placement', value: string) => {
    const numValue = value === '' ? 0 : parseInt(value)
    if (!isNaN(numValue)) {
      setDraftScores((prev: any) => ({
        ...prev,
        [teamId]: { ...prev[teamId], [field]: numValue }
      }))
    }
  }

  const saveMatchScores = async () => {
    setIsSaving(true)
    try {
      // 1. Update Match Entries (Teams Kills/Placement)
      const updatePromises = Object.keys(draftScores).map(teamId => {
        const s = draftScores[teamId]
        return supabase.from('match_entries').update({
          kills: s.kills,
          placement_points: s.placement,
          total_points: s.kills + s.placement
        }).eq('id', s.entry_id)
      })
      await Promise.all(updatePromises)

      // 2. Update MAP in the matches table
      if (currentMatch?.id) {
        const { error: mapError } = await supabase.from('matches').update({
          map_name: selectedMap 
        }).eq('id', currentMatch.id)
        
        // Agar Supabase me save fail hua, toh ye hume bata dega
        if (mapError) {
          console.error("MAP SAVE ERROR:", mapError);
          alert("Map save nahi hua! Kya aapne Supabase me 'map_name' column banaya hai?");
          return; // Yahan rok dega taaki reset na ho
        }
      }

      await fetchData() 
    } catch (error) {
      console.error(error)
      alert("Error saving scores & map!")
    } finally {
      setIsSaving(false)
    }
  }

  const shareLink = async () => {
    const url = `${window.location.origin}/view/${id}`
    if (navigator.share) {
      try {
        await navigator.share({ title: tournament?.name || 'Tournament Standings', url })
        return
      } catch {
        // user cancelled the native share sheet — fall through to clipboard copy
      }
    }
    await navigator.clipboard.writeText(url)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const addNewMatch = async () => {
    setIsAddingMatch(true)
    try {
      const newMatchNumber = matches.length + 1
      const { data: newMatch, error: matchError } = await supabase.from('matches').insert({
        tournament_id: id, match_number: newMatchNumber, map_name: "Bermuda" 
      }).select().single()
      
      if (matchError) throw matchError

      const newEntries = teams.map(team => ({
        match_id: newMatch.id, team_id: team.id, kills: 0, placement_points: 0, total_points: 0, is_rush_active: false, is_booyah: false
      }))
      const { error: entriesError } = await supabase.from('match_entries').insert(newEntries)
      if (entriesError) throw entriesError

      const updatedMatches = await fetchData()
      if (updatedMatches) {
        setCurrentGameIndex(updatedMatches.length - 1)
      }
    } catch (error: any) {
      alert("Failed to add match: " + error.message)
    } finally {
      setIsAddingMatch(false)
    }
  }

  if (loading && !matches.length) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
        <p className="text-xl animate-pulse text-orange-500 font-bold">Loading Dashboard...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 md:p-8 font-sans">
      <style dangerouslySetInnerHTML={{__html: `
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      `}} />

      <div className="max-w-[1400px] mx-auto space-y-10">
        
        {/* ================= HEADER ================= */}
        <div className="bg-[#141414] rounded-xl p-8 border border-gray-800 flex justify-between items-center shadow-lg shadow-orange-900/5">
          <div>
            <h1 className="text-4xl font-black text-orange-500 uppercase tracking-widest italic mb-2 drop-shadow-md">
              {tournament?.name}
            </h1>
            <span className="bg-green-900/30 text-green-500 px-3 py-1.5 rounded-sm text-xs font-bold border border-green-800/50 uppercase tracking-widest">
              Organizer: {tournament?.organizer_name}
            </span>
          </div>
          <button
            onClick={shareLink}
            className="flex items-center gap-2 bg-cyan-700/20 hover:bg-cyan-700/40 text-cyan-400 border border-cyan-700/50 font-bold py-2.5 px-5 rounded-lg transition-colors text-sm shrink-0"
          >
            {linkCopied ? <Check size={16} /> : <Share2 size={16} />}
            {linkCopied ? "LINK COPIED!" : "SHARE LINK"}
          </button>
        </div>

        {/* ================= GAME POINTS TABLE ================= */}
        <div className="flex items-start gap-4">
          
          <button onClick={prevGame} disabled={currentGameIndex === 0} className="flex items-center justify-center gap-1 bg-[#1a1a1a] hover:bg-[#2a2a2a] disabled:opacity-30 disabled:hover:bg-[#1a1a1a] border border-gray-800 rounded-lg font-bold text-sm transition-colors w-[48px] md:w-[100px] h-[48px] shrink-0">
            <ChevronLeft size={20} /> <span className="hidden md:block">PREV</span>
          </button>

          <div className="flex-1 bg-[#111111] border border-[#27272a] rounded-xl overflow-visible shadow-2xl">
            
            <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#18181b] border-b border-[#27272a] rounded-t-xl">
              
              {/* LEFT SIDE: Title & Custom Dropdown */}
              <div className="flex items-center gap-6">
                <h2 className="text-3xl font-black italic text-orange-500 tracking-wide drop-shadow-sm uppercase">
                  GAME {currentMatch?.match_number || currentGameIndex + 1}
                </h2>

                {/* ================================================== */}
                {/* CUSTOM DROPDOWN (With Increased Fonts) */}
                {/* ================================================== */}
                <div className="relative" ref={mapDropdownRef}>
                  
                  {/* Dropdown Button */}
                  <button
                    onClick={() => setIsMapDropdownOpen(!isMapDropdownOpen)}
                    className="flex items-center gap-2 bg-[#111111] border border-[#27272a] px-4 py-2.5 rounded-lg hover:bg-[#1f1f22] transition-colors outline-none shadow-sm"
                  >
                    <span className="text-sx font-black text-gray-500 uppercase tracking-widest">MAP:</span>
                    <span className="text-cyan-400 text-base font-bold">{selectedMap}</span>
                  </button>

                  {/* Dropdown Menu */}
                  {isMapDropdownOpen && (
                    <div className="absolute top-full left-0 mt-2 w-48 bg-[#18181b] border border-[#27272a] rounded-xl shadow-2xl overflow-hidden z-50 flex flex-col py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                      {MAP_OPTIONS.map((mapName) => {
                        const isSelected = selectedMap === mapName;
                        return (
                          <div
                            key={mapName}
                            onClick={() => {
                              setSelectedMap(mapName)
                              setIsMapDropdownOpen(false)
                            }}
                            className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-400'
                                : 'text-gray-300 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                            }`}
                          >
                            <Map size={18} className={isSelected ? "text-cyan-400" : "text-gray-500"} />
                            <span className="text-base font-semibold">{mapName}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
                {/* ================================================== */}

              </div>
              
              {/* RIGHT SIDE: Action Buttons */}
              <div className="flex gap-3 relative z-0">
                <button 
                  onClick={saveMatchScores} 
                  disabled={isSaving}
                  className="flex items-center gap-2 bg-green-700/20 hover:bg-green-700/40 text-green-500 border border-green-700/50 font-bold py-2 px-6 rounded transition-colors text-sm"
                >
                  <Save size={16} /> {isSaving ? "SAVING..." : "SAVE & SORT"}
                </button>
                <button 
                  onClick={addNewMatch}
                  disabled={isAddingMatch}
                  className="bg-[#ff4500] hover:bg-[#e03e00] text-white font-bold py-2 px-6 rounded transition-colors text-sm"
                >
                  {isAddingMatch ? "ADDING..." : "+ ADD MATCH"}
                </button>
              </div>
            </div>

            {/* Rest of Table */}
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-[#141414] border-b border-[#27272a]">
                    <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase tracking-wider text-center w-20 border-r border-[#27272a]">Rank</th>
                    <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase tracking-wider border-r border-[#27272a] w-[30%]">Team</th>
                    <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase tracking-wider text-center border-r border-[#27272a] w-[20%]">Eliminations</th>
                    <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase tracking-wider text-center border-r border-[#27272a] w-[20%]">Placement Points</th>
                    <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase tracking-wider text-center bg-[#2a170d]/50 w-[20%]">Total Points</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTeams.map((team, index) => {
                    const draft = draftScores[team.id] || { kills: 0, placement: 0 }
                    const liveTotal = draft.kills + draft.placement;
                    const isRankOne = index === 0 && team.saved_total > 0;
                    
                    return (
                      <tr 
                        key={team.id} 
                        className={`border-b border-[#27272a]/50 hover:bg-white/5 transition-colors group ${
                          isRankOne ? "bg-[#142918] border-l-4 border-l-orange-500" : "border-l-4 border-l-transparent"
                        }`}
                      >
                        <td className="py-2 px-6 text-center border-r border-[#27272a]/50">
                          <span className={`font-black text-sm ${isRankOne ? 'text-orange-500' : 'text-gray-400'}`}>#{index + 1}</span>
                        </td>
                        
                        <td className="py-2 px-6 border-r border-[#27272a]/50 relative">
                          <div className="flex items-center justify-between pr-4">
                            <span className={`font-bold truncate ${isRankOne ? 'text-white' : 'text-gray-200'}`}>
                              {team.name}
                            </span>
                            
                            {/* BOOYAH BADGE */}
                            {draft.placement === 12 && (
                              <img 
                                src="/booyah.png" 
                                alt="Booyah!" 
                                className="absolute right-8 top-1/2 -translate-y-1/2 h-20 w-auto object-contain animate-pulse drop-shadow-xl z-10 pointer-events-none" 
                              />
                            )}
                          </div>
                        </td>
                        
                        <td className="py-2 px-6 text-center border-r border-[#27272a]/50">
                          <input 
                            type="number" min="0"
                            value={draft.kills}
                            onChange={(e) => handleScoreChange(team.id, 'kills', e.target.value)}
                            onFocus={(e) => e.target.select()} 
                            className="w-16 bg-transparent hover:bg-[#27272a] focus:bg-[#27272a] border-b border-transparent focus:border-orange-500 text-center font-mono text-gray-100 font-semibold py-1 outline-none transition-colors rounded-sm"
                          />
                        </td>
                        
                        <td className="py-2 px-6 text-center border-r border-[#27272a]/50">
                          <input 
                            type="number" min="0" max="12"
                            value={draft.placement}
                            onChange={(e) => handleScoreChange(team.id, 'placement', e.target.value)}
                            onFocus={(e) => e.target.select()} 
                            className="w-16 bg-transparent hover:bg-[#27272a] focus:bg-[#27272a] border-b border-transparent focus:border-orange-500 text-center font-mono text-gray-100 font-semibold py-1 outline-none transition-colors rounded-sm"
                          />
                        </td>

                        <td className="py-2 px-6 text-center font-black text-lg text-orange-500 bg-[#2a170d]/60">
                          {liveTotal}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="py-5 flex justify-center flex-wrap gap-2 bg-[#0a0a0a]/50 px-4">
              {matches.map((_, i) => (
                <div 
                  key={i} 
                  className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                    i === currentGameIndex ? "bg-orange-500" : "bg-[#27272a] hover:bg-gray-600"
                  }`} 
                  onClick={() => setCurrentGameIndex(i)}
                  title={`Go to Game ${i + 1}`}
                />
              ))}
            </div>
          </div>

          <button onClick={nextGame} disabled={currentGameIndex === matches.length - 1} className="flex items-center justify-center gap-1 bg-[#1a1a1a] hover:bg-[#2a2a2a] disabled:opacity-30 disabled:hover:bg-[#1a1a1a] border border-gray-800 rounded-lg font-bold text-sm transition-colors w-[48px] md:w-[100px] h-[48px] shrink-0">
            <span className="hidden md:block">NEXT</span> <ChevronRight size={20} />
          </button>
        </div>

        {/* ================= OVERALL STANDINGS ================= */}
        <div className="pt-10 pb-12">
           <h2 className="text-2xl font-black italic text-gray-400 mb-6 px-2 uppercase tracking-widest">Overall Standings</h2>
           
           <div className="flex items-start gap-4">
             
             <div className="w-[48px] md:w-[100px] shrink-0 invisible"></div>

             <div className="flex-1 bg-[#111111] border border-[#27272a] rounded-xl overflow-visible shadow-xl relative">
               <table className="w-full table-fixed text-left border-collapse">
                 <thead>
                   <tr className="bg-[#141414] border-b border-[#27272a]">
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase text-center w-20 border-r border-[#27272a] rounded-tl-xl">Rank</th>
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase border-r border-[#27272a] w-[25%]">Team</th>
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase text-center border-r border-[#27272a] w-24">Booyah</th>
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase text-center border-r border-[#27272a] w-[20%]">Eliminations</th>
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase text-center border-r border-[#27272a] w-[20%]">Placement Points</th>
                     <th className="py-4 px-6 text-orange-500 text-xs font-black uppercase text-center text-orange-400 w-[20%] rounded-tr-xl">Total Points</th>
                   </tr>
                 </thead>
                 <tbody>
                   {overallTeamsData.map((team, index) => {
                      return (
                      <tr key={team.id} className="border-b border-[#27272a]/50 hover:bg-white/5 transition-colors">
                        
                        <td className="py-4 px-6 text-center font-black text-gray-400 border-r border-[#27272a]/50 relative">
                          {(team.isActivated || team.hasWonTournament) && (
                            <div className="absolute top-1/2 -translate-y-1/2 left-[-53px] z-10 pointer-events-none">
                              <img 
                                src={team.hasWonTournament ? "/won.png" : "/activated.png"} 
                                alt="Champions Rush Status" 
                                className="h-8 md:h-12 w-auto object-contain drop-shadow-xl"
                              />
                            </div>
                          )}
                          #{index + 1}
                        </td>
                        
                        <td className="py-4 px-6 border-r border-[#27272a]/50">
                          <span className="font-bold text-gray-200 truncate">{team.name}</span>
                        </td>
                        
                        <td className="py-4 px-6 text-center font-mono text-gray-300 font-bold border-r border-[#27272a]/50">
                          {team.booyahs > 0 ? team.booyahs : "-"}
                        </td>
                        
                        <td className="py-4 px-6 text-center font-mono text-gray-300 border-r border-[#27272a]/50">{team.eliminations}</td>
                        <td className="py-4 px-6 text-center font-mono text-gray-300 border-r border-[#27272a]/50">{team.placementPoints}</td>
                        <td className="py-4 px-6 text-center font-black text-xl text-orange-500 bg-[#2a170d]/30">
                          {team.grandTotal}
                        </td>
                      </tr>
                   )})}
                 </tbody>
               </table>
             </div>

             <div className="w-[48px] md:w-[100px] shrink-0 invisible"></div>

           </div>
        </div>

      </div>
    </div>
  )
}