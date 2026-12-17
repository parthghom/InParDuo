// Shared scoring logic — used by BOTH the organizer's edit page
// (src/app/tournament/[id]/page.tsx) and the public read-only page
// (src/app/view/[id]/page.tsx), so the points math only lives in one place.

export const CHAMPIONS_RUSH_THRESHOLD = 90
export const MAP_OPTIONS = ['Bermuda', 'Purgatory', 'Kalahari', 'Solara', 'NeXTerra']

export type Team = {
  id: string
  name: string
  logo_url?: string | null
  entry_order: number
}

export type Match = {
  id: string
  match_number: number
  status?: string
  map_name?: string | null
}

export type MatchEntry = {
  id: string
  match_id: string
  team_id: string
  kills: number
  placement_points: number
  total_points?: number
}

export function getDisplayTeamsForMatch(teams: Team[], matchEntries: MatchEntry[], currentMatch?: Match) {
  const displayTeams = teams.map((team) => {
    const entry = matchEntries.find((e) => e.team_id === team.id && e.match_id === currentMatch?.id)
    return {
      ...team,
      saved_kills: entry?.kills || 0,
      saved_placement: entry?.placement_points || 0,
      saved_total: (entry?.kills || 0) + (entry?.placement_points || 0),
    }
  })

  displayTeams.sort((a, b) => {
    if (b.saved_total !== a.saved_total) return b.saved_total - a.saved_total
    const aBooyah = a.saved_placement === 12 ? 1 : 0
    const bBooyah = b.saved_placement === 12 ? 1 : 0
    if (bBooyah !== aBooyah) return bBooyah - aBooyah
    return b.saved_kills - a.saved_kills
  })

  return displayTeams
}

export function getOverallStandings(teams: Team[], matches: Match[], matchEntries: MatchEntry[]) {
  const overallTeamsData = teams.map((team) => {
    const teamEntries = matchEntries.filter((e) => e.team_id === team.id)

    const sortedEntries = teamEntries.sort((a, b) => {
      const matchA = matches.find((m) => m.id === a.match_id)
      const matchB = matches.find((m) => m.id === b.match_id)
      return (matchA?.match_number || 0) - (matchB?.match_number || 0)
    })

    let runningTotal = 0
    let isActivated = false
    let hasWonTournament = false
    let totalKills = 0
    let totalPlacement = 0
    let booyahs = 0
    let lastMatchPlacementPts = 0

    sortedEntries.forEach((entry) => {
      const matchKills = entry.kills || 0
      const matchPlacementPts = entry.placement_points || 0
      const matchTotal = matchKills + matchPlacementPts
      const isBooyah = matchPlacementPts === 12

      if (isBooyah) booyahs++
      totalKills += matchKills
      totalPlacement += matchPlacementPts

      if (isActivated && isBooyah) {
        hasWonTournament = true
      }

      runningTotal += matchTotal
      lastMatchPlacementPts = matchPlacementPts

      if (runningTotal >= CHAMPIONS_RUSH_THRESHOLD) {
        isActivated = true
      }
    })

    return {
      ...team,
      eliminations: totalKills,
      placementPoints: totalPlacement,
      grandTotal: runningTotal,
      booyahs,
      isActivated,
      hasWonTournament,
      lastMatchPlacementPts,
    }
  })

  overallTeamsData.sort((a, b) => {
    if (b.grandTotal !== a.grandTotal) return b.grandTotal - a.grandTotal
    if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs
    if (b.eliminations !== a.eliminations) return b.eliminations - a.eliminations
    return b.lastMatchPlacementPts - a.lastMatchPlacementPts
  })

  return overallTeamsData
}