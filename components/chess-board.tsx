'use client'

import { cn } from '@/lib/utils'
import { Board, Position, getPieceSymbol, Move, Piece } from '@/lib/chess'

export interface AnimatingPiece {
  piece: Piece
  from: Position
  to: Position
}

interface ChessBoardProps {
  board: Board
  selectedSquare: Position | null
  validMoves: Position[]
  lastMove: Move | null
  onSquareClick: (position: Position) => void
  animatingPiece: AnimatingPiece | null
}

export function ChessBoard({
  board,
  selectedSquare,
  validMoves,
  lastMove,
  onSquareClick,
  animatingPiece,
}: ChessBoardProps) {
  const isValidMove = (row: number, col: number) =>
    validMoves.some(m => m.row === row && m.col === col)
  
  const isSelected = (row: number, col: number) =>
    selectedSquare?.row === row && selectedSquare?.col === col
  
  const isLastMove = (row: number, col: number) =>
    lastMove && ((lastMove.from.row === row && lastMove.from.col === col) ||
                 (lastMove.to.row === row && lastMove.to.col === col))
  
  const isAnimatingFrom = (row: number, col: number) =>
    animatingPiece && animatingPiece.from.row === row && animatingPiece.from.col === col
  
  // Calculate square size based on responsive classes (w-12 sm:w-14 md:w-16)
  const getSquareSize = () => {
    if (typeof window === 'undefined') return 64
    if (window.innerWidth >= 768) return 64 // md
    if (window.innerWidth >= 640) return 56 // sm
    return 48 // base
  }
  
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1']

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        {/* Rank labels (left side) */}
        <div className="absolute -left-6 top-0 bottom-0 flex flex-col justify-around">
          {ranks.map(rank => (
            <span key={rank} className="text-xs text-muted-foreground font-medium h-[calc(100%/8)] flex items-center">
              {rank}
            </span>
          ))}
        </div>
        
        {/* Board */}
        <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-2xl border-4 border-border relative">
          {board.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const isLight = (rowIndex + colIndex) % 2 === 0
              const valid = isValidMove(rowIndex, colIndex)
              const selected = isSelected(rowIndex, colIndex)
              const lastMoveSquare = isLastMove(rowIndex, colIndex)
              const hasCapture = valid && piece !== null
              
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => onSquareClick({ row: rowIndex, col: colIndex })}
                  className={cn(
                    'w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex items-center justify-center relative transition-all duration-150',
                    isLight ? 'bg-amber-100' : 'bg-amber-800',
                    selected && 'ring-4 ring-primary ring-inset',
                    lastMoveSquare && !selected && (isLight ? 'bg-amber-200' : 'bg-amber-700'),
                    'hover:brightness-110'
                  )}
                  aria-label={`${files[colIndex]}${ranks[rowIndex]}${piece ? ` ${piece.color} ${piece.type}` : ''}`}
                >
                  {/* Valid move indicator */}
                  {valid && !hasCapture && (
                    <div className="absolute w-3 h-3 rounded-full bg-black/30" />
                  )}
                  
                  {/* Capture indicator */}
                  {hasCapture && (
                    <div className="absolute inset-1 rounded-full border-4 border-black/30" />
                  )}
                  
                  {/* Piece - hide if it's currently animating */}
                  {piece && !isAnimatingFrom(rowIndex, colIndex) && (
                    <span 
                      className={cn(
                        'text-4xl sm:text-5xl md:text-5xl select-none relative z-10 drop-shadow-lg transition-transform',
                        selected && 'scale-110',
                        piece.color === 'white' ? 'text-stone-100 [text-shadow:_0_2px_4px_rgb(0_0_0_/_0.5)]' : 'text-stone-900'
                      )}
                    >
                      {getPieceSymbol(piece)}
                    </span>
                  )}
                </button>
              )
            })
          )}
          
          {/* Animated piece overlay */}
          {animatingPiece && (
            <div
              className="absolute pointer-events-none z-50 flex items-center justify-center transition-transform duration-300 ease-out"
              style={{
                width: 'calc(100% / 8)',
                height: 'calc(100% / 8)',
                transform: `translate(${animatingPiece.to.col * 100}%, ${animatingPiece.to.row * 100}%)`,
              }}
            >
              <span 
                className={cn(
                  'text-4xl sm:text-5xl md:text-5xl select-none drop-shadow-lg',
                  animatingPiece.piece.color === 'white' 
                    ? 'text-stone-100 [text-shadow:_0_2px_4px_rgb(0_0_0_/_0.5)]' 
                    : 'text-stone-900'
                )}
              >
                {getPieceSymbol(animatingPiece.piece)}
              </span>
            </div>
          )}
        </div>
        
        {/* File labels (bottom) */}
        <div className="flex justify-around mt-1 px-0">
          {files.map(file => (
            <span key={file} className="text-xs text-muted-foreground font-medium w-12 sm:w-14 md:w-16 text-center">
              {file}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
