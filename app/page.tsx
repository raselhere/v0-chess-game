import { ChessGame } from '@/components/chess-game'

export default function Home() {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center py-8">
      <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-8 text-center">
        Chess
      </h1>
      <ChessGame />
    </main>
  )
}
