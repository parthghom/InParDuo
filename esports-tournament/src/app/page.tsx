import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#121212] flex flex-col items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-6">
          Welcome to Esports Tournament
        </h1>
        <Link 
          href="/create-tournament"
          className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
        >
          Create Tournament
        </Link>
      </div>
    </main>
  )
}