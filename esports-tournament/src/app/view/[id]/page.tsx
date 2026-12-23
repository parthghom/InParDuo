"use client"
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Crown, ChevronLeft, ChevronRight, Radio } from 'lucide-react'
import {
  Team,
  Match,
  MatchEntry,
  getDisplayTeamsForMatch,
  getOverallStandings,
} from '@/lib/standings'

// ============================================================================
// PUBLIC, READ-ONLY STANDINGS PAGE
// No login required. This is the link organizers share with players/viewers.
// Anyone can view it (RLS allows public SELECT on these tables), but nobody
// can edit anything from here — there is no save/add-match UI at all.
// ============================================================================

export default function PublicTournamentView() {
  const params = useParams()
  const id = params.id as string

  const [tournament, setTournament] = useState<any>(null)
  const [teams, setTeams] = useState<Team[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [matchEntries, setMatchEntries] = useState<MatchEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [currentGameIndex, setCurrentGameIndex] = useState(0)
  const [justUpdated, setJustUpdated] = useState(false)

  useEffect(() => {
    fetchData()
  }, [id])

  // -------- LIVE UPDATES --------
  // Whenever the organizer saves scores, updates the map, or adds a new
  // match, this pushes a refetch to everyone currently viewing the link —
  // no manual refresh needed.
  useEffect(() => {
    if (!id) return

    const channel = supabase
      .channel(`public-tournament-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `tournament_id=eq.${id}` },
        () => refetchAndFlash()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_entries', filter: `tournament_id=eq.${id}` },
        () => refetchAndFlash()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  async function refetchAndFlash() {
    await fetchData()
    setJustUpdated(true)
    setTimeout(() => setJustUpdated(false), 2000)
  }

  async function fetchData() {
    if (!id) return null

    const { data: tourneyData } = await supabase.from('tournaments').select('*').eq('id', id).single()
    if (tourneyData) setTournament(tourneyData)

    const { data: teamsData } = await supabase.from('teams').select('*').eq('tournament_id', id).order('entry_order', { ascending: true })
    if (teamsData) setTeams(teamsData)

    const { data: matchesData } = await supabase.from('matches').select('*').eq('tournament_id', id).order('match_number', { ascending: true })
    if (matchesData) setMatches(matchesData)

    if (matchesData && matchesData.length > 0) {
      const { data: entriesData } = await supabase.from('match_entries').select('*').in('match_id', matchesData.map((m) => m.id))
      if (entriesData) setMatchEntries(entriesData)
    }

    setLoading(false)
    return matchesData
  }

  const currentMatch = matches[currentGameIndex]
  const displayTeams = getDisplayTeamsForMatch(teams, matchEntries, currentMatch)
  const overallTeamsData = getOverallStandings(teams, matches, matchEntries)

  const nextGame = () => { if (currentGameIndex < matches.length - 1) setCurrentGameIndex((prev) => prev + 1) }
  const prevGame = () => { if (currentGameIndex > 0) setCurrentGameIndex((prev) => prev - 1) }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
        <p className="text-xl animate-pulse text-orange-500 font-bold">Loading Standings...</p>
      </div>
    )
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white p-6 text-center">
        <p className="text-lg text-gray-400">This tournament link doesn&apos;t exist or was removed.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-3 sm:p-6 font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      `}} />

      <div className="max-w-2xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="bg-[#141414] rounded-xl p-5 border border-gray-800 shadow-lg shadow-orange-900/5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-black text-orange-500 uppercase tracking-widest italic mb-1 truncate">
                {tournament.name}
              </h1>
              <span className="inline-block bg-green-900/30 text-green-500 px-2.5 py-1 rounded-sm text-[11px] font-bold border border-green-800/50 uppercase tracking-widest">
                Organizer: {tournament.organizer_name}
              </span>
            </div>
            {justUpdated && (
              <span className="shrink-0 flex items-center gap-1.5 bg-orange-500/10 text-orange-400 text-[11px] font-bold px-2.5 py-1.5 rounded-full border border-orange-500/30 animate-pulse">
                <Radio size={12} /> LIVE
              </span>
            )}
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="bg-[#111111] border border-[#27272a] rounded-xl p-8 text-center text-gray-400">
            No matches have been added to this tournament yet.
          </div>
        ) : (
          <>
            {/* GAME NAVIGATION */}
            <div className="bg-[#111111] border border-[#27272a] rounded-xl overflow-hidden shadow-xl">

              <div className="p-4 flex items-center justify-between bg-[#18181b] border-b border-[#27272a]">
                <button
                  onClick={prevGame}
                  disabled={currentGameIndex === 0}
                  className="flex items-center justify-center gap-1 bg-[#1a1a1a] hover:bg-[#2a2a2a] disabled:opacity-30 border border-gray-800 rounded-lg font-bold text-sm h-11 w-11 shrink-0"
                >
                  <ChevronLeft size={20} />
                </button>

                <div className="flex flex-col items-center">
                  <h2 className="text-xl font-black italic text-orange-500 tracking-wide uppercase">
                    GAME {currentMatch?.match_number || currentGameIndex + 1}
                  </h2>
                  {currentMatch?.map_name && (
                    <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest mt-0.5">
                      {currentMatch.map_name}
                    </span>
                  )}
                </div>

                <button
                  onClick={nextGame}
                  disabled={currentGameIndex === matches.length - 1}
                  className="flex items-center justify-center gap-1 bg-[#1a1a1a] hover:bg-[#2a2a2a] disabled:opacity-30 border border-gray-800 rounded-lg font-bold text-sm h-11 w-11 shrink-0"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Per-game standings table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#141414] border-b border-[#27272a]">
                      <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase tracking-wider text-center w-10 border-r border-[#27272a]">#</th>
                      <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase tracking-wider border-r border-[#27272a]">Team</th>
                      <th className="py-3 px-2 text-orange-500 text-[10px] font-black uppercase tracking-wider text-center border-r border-[#27272a]">Kills</th>
                      <th className="py-3 px-2 text-orange-500 text-[10px] font-black uppercase tracking-wider text-center border-r border-[#27272a]">Place</th>
                      <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase tracking-wider text-center bg-[#2a170d]/50">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayTeams.map((team, index) => {
                      const isRankOne = index === 0 && team.saved_total > 0
                      return (
                        <tr
                          key={team.id}
                          className={`border-b border-[#27272a]/50 ${isRankOne ? "bg-[#142918] border-l-4 border-l-orange-500" : "border-l-4 border-l-transparent"}`}
                        >
                          <td className="py-2.5 px-3 text-center border-r border-[#27272a]/50">
                            <span className={`font-black text-xs ${isRankOne ? 'text-orange-500' : 'text-gray-400'}`}>#{index + 1}</span>
                          </td>
                          <td className="py-2.5 px-3 border-r border-[#27272a]/50 relative">
                            <div className="flex items-center gap-2">
                              <span className={`font-bold truncate ${isRankOne ? 'text-white' : 'text-gray-200'}`}>{team.name}</span>
                              {team.saved_placement === 12 && (
                                <img src="/booyah.png" alt="Booyah!" className="h-6 w-auto object-contain" />
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono text-gray-200 font-semibold border-r border-[#27272a]/50">{team.saved_kills}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-gray-200 font-semibold border-r border-[#27272a]/50">{team.saved_placement}</td>
                          <td className="py-2.5 px-3 text-center font-black text-base text-orange-500 bg-[#2a170d]/60">{team.saved_total}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Game dots (tap to jump to a game, same as the carousel dots) */}
              <div className="py-4 flex justify-center flex-wrap gap-2 bg-[#0a0a0a]/50 px-4">
                {matches.map((_, i) => (
                  <button
                    key={i}
                    className={`h-3 w-3 rounded-full transition-colors ${i === currentGameIndex ? "bg-orange-500" : "bg-[#27272a]"}`}
                    onClick={() => setCurrentGameIndex(i)}
                    aria-label={`Go to Game ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* OVERALL STANDINGS */}
            <div>
              <h2 className="text-lg font-black italic text-gray-400 mb-3 px-1 uppercase tracking-widest">Overall Standings</h2>

              <div className="bg-[#111111] border border-[#27272a] rounded-xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#141414] border-b border-[#27272a]">
                        <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase text-center w-10 border-r border-[#27272a]">#</th>
                        <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase border-r border-[#27272a]">Team</th>
                        <th className="py-3 px-2 text-orange-500 text-[10px] font-black uppercase text-center border-r border-[#27272a]">Elims</th>
                        <th className="py-3 px-2 text-orange-500 text-[10px] font-black uppercase text-center border-r border-[#27272a]">Place</th>
                        <th className="py-3 px-3 text-orange-500 text-[10px] font-black uppercase text-center">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overallTeamsData.map((team, index) => (
                        <tr key={team.id} className="border-b border-[#27272a]/50">
                          <td className="py-3 px-3 text-center font-black text-gray-400 border-r border-[#27272a]/50 relative">
                            {(team.isActivated || team.hasWonTournament) && (
                              <Crown size={14} className={`inline-block mr-1 ${team.hasWonTournament ? 'text-yellow-400' : 'text-orange-500'}`} />
                            )}
                            #{index + 1}
                          </td>
                          <td className="py-3 px-3 border-r border-[#27272a]/50">
                            <span className="font-bold text-gray-200 truncate">{team.name}</span>
                          </td>
                          <td className="py-3 px-2 text-center font-mono text-gray-300 border-r border-[#27272a]/50">{team.eliminations}</td>
                          <td className="py-3 px-2 text-center font-mono text-gray-300 border-r border-[#27272a]/50">{team.placementPoints}</td>
                          <td className="py-3 px-3 text-center font-black text-base text-orange-500 bg-[#2a170d]/30">{team.grandTotal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        <p className="text-center text-[11px] text-gray-600 pb-4">Live standings · Updates automatically</p>
      </div>
    </div>
  )
}