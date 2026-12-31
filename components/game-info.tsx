'use client'

import { PieceColor, Piece, Move, getMoveNotation, getPieceSymbol } from '@/lib/chess'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

interface GameInfoProps {
  currentTurn: PieceColor
  capturedPieces: { white: Piece[]; black: Piece[] }
  moveHistory: Move[]
  isCheck: boolean
  isCheckmate: boolean
  isStalemate: boolean
  isAIMode?: boolean
  isAIThinking?: boolean
}

const pieceOrder = ['queen', 'rook', 'bishop', 'knight', 'pawn'] as const

function sortPieces(pieces: Piece[]): Piece[] {
  return [...pieces].sort((a, b) => {
    return pieceOrder.indexOf(a.type as typeof pieceOrder[number]) - 
           pieceOrder.indexOf(b.type as typeof pieceOrder[number])
  })
}

function CapturedPieces({ pieces, color }: { pieces: Piece[]; color: PieceColor }) {
  const sorted = sortPieces(pieces)
  const enemyColor = color === 'white' ? 'black' : 'white'
  
  return (
    <div className="flex flex-wrap gap-0.5 min-h-8">
      {sorted.map((piece, i) => (
        <span 
          key={i} 
          className={cn(
            'text-xl',
            enemyColor === 'white' ? 'text-stone-200' : 'text-stone-800'
          )}
        >
          {getPieceSymbol({ ...piece, color: enemyColor })}
        </span>
      ))}
    </div>
  )
}

export function GameInfo({
  currentTurn,
  capturedPieces,
  moveHistory,
  isCheck,
  isCheckmate,
  isStalemate,
  isAIMode = false,
  isAIThinking = false,
}: GameInfoProps) {
  const moves: { white: string; black?: string; moveNum: number }[] = []
  
  for (let i = 0; i < moveHistory.length; i += 2) {
    moves.push({
      moveNum: Math.floor(i / 2) + 1,
      white: getMoveNotation(moveHistory[i], i),
      black: moveHistory[i + 1] ? getMoveNotation(moveHistory[i + 1], i + 1) : undefined,
    })
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-xs">
      {/* Game Status */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Game Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-8 h-8 rounded-full border-2 shadow-inner',
              currentTurn === 'white' 
                ? 'bg-stone-100 border-stone-300' 
                : 'bg-stone-800 border-stone-600'
            )} />
            <div className="flex flex-col">
              <span className="font-medium capitalize">
                {isCheckmate ? (
                  <span className="text-destructive">
                    Checkmate! {currentTurn === 'white' ? 'Black' : 'White'} wins!
                  </span>
                ) : isStalemate ? (
                  <span className="text-muted-foreground">Stalemate - Draw</span>
                ) : isAIThinking ? (
                  <span className="text-muted-foreground animate-pulse">AI is thinking...</span>
                ) : (
                  <>
                    {isAIMode && currentTurn === 'black' ? 'AI' : currentTurn}{"'s turn"}
                    {isCheck && <span className="text-destructive ml-2">(Check!)</span>}
                  </>
                )}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Captured Pieces */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Captured Pieces</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wide">White captured:</span>
            <CapturedPieces pieces={capturedPieces.black} color="white" />
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wide">Black captured:</span>
            <CapturedPieces pieces={capturedPieces.white} color="black" />
          </div>
        </CardContent>
      </Card>

      {/* Move History */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Move History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-40 px-6 pb-4">
            {moves.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No moves yet</p>
            ) : (
              <div className="flex flex-col gap-1">
                {moves.map(({ moveNum, white, black }) => (
                  <div key={moveNum} className="flex gap-2 text-sm font-mono">
                    <span className="text-muted-foreground w-6">{moveNum}.</span>
                    <span className="w-16">{white}</span>
                    <span className="w-16">{black || ''}</span>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
