'use client'

import { useState, useCallback, useEffect } from 'react'
import { ChessBoard, AnimatingPiece } from './chess-board'
import { GameInfo } from './game-info'
import { 
  createInitialGameState, 
  getValidMoves, 
  makeMove, 
  getAIMove,
  Position, 
  GameState,
  Difficulty 
} from '@/lib/chess'
import { Button } from '@/components/ui/button'
import { RotateCcw, Bot, Users } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export function ChessGame() {
  const [gameState, setGameState] = useState<GameState>(createInitialGameState)
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null)
  const [validMoves, setValidMoves] = useState<Position[]>([])
  const [isAIMode, setIsAIMode] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [isAIThinking, setIsAIThinking] = useState(false)
  const [animatingPiece, setAnimatingPiece] = useState<AnimatingPiece | null>(null)
  
  const ANIMATION_DURATION = 300 // ms

  // AI makes a move when it's black's turn in AI mode
  useEffect(() => {
    if (!isAIMode || gameState.currentTurn !== 'black' || gameState.isCheckmate || gameState.isStalemate) {
      return
    }

    setIsAIThinking(true)
    
    // Add a small delay to make the AI feel more natural
    const timeout = setTimeout(() => {
      const aiMove = getAIMove(gameState, difficulty)
      
      if (aiMove) {
        const piece = gameState.board[aiMove.from.row][aiMove.from.col]
        if (piece) {
          // Start animation
          setAnimatingPiece({
            piece,
            from: aiMove.from,
            to: aiMove.to,
          })
          
          // After animation completes, update the game state
          setTimeout(() => {
            const newState = makeMove(gameState, aiMove.from, aiMove.to)
            setGameState(newState)
            setAnimatingPiece(null)
            setIsAIThinking(false)
          }, ANIMATION_DURATION)
        } else {
          const newState = makeMove(gameState, aiMove.from, aiMove.to)
          setGameState(newState)
          setIsAIThinking(false)
        }
      } else {
        setIsAIThinking(false)
      }
    }, 500)

    return () => clearTimeout(timeout)
  }, [gameState, isAIMode, difficulty])

  const handleSquareClick = useCallback((position: Position) => {
    // Don't allow moves when AI is thinking, it's AI's turn, or during animation
    if (isAIThinking || animatingPiece || (isAIMode && gameState.currentTurn === 'black')) {
      return
    }

    const piece = gameState.board[position.row][position.col]
    
    // If a square is already selected
    if (selectedSquare) {
      // Check if clicking on a valid move
      const isValid = validMoves.some(
        m => m.row === position.row && m.col === position.col
      )
      
      if (isValid) {
        // Get the piece being moved for animation
        const piece = gameState.board[selectedSquare.row][selectedSquare.col]
        
        if (piece) {
          // Start animation
          setAnimatingPiece({
            piece,
            from: selectedSquare,
            to: position,
          })
          setSelectedSquare(null)
          setValidMoves([])
          
          // After animation completes, update the game state
          setTimeout(() => {
            const newState = makeMove(gameState, selectedSquare, position)
            setGameState(newState)
            setAnimatingPiece(null)
          }, ANIMATION_DURATION)
        } else {
          const newState = makeMove(gameState, selectedSquare, position)
          setGameState(newState)
          setSelectedSquare(null)
          setValidMoves([])
        }
        return
      }
      
      // If clicking on own piece, select it instead
      if (piece && piece.color === gameState.currentTurn) {
        setSelectedSquare(position)
        setValidMoves(getValidMoves(gameState, position))
        return
      }
      
      // Otherwise deselect
      setSelectedSquare(null)
      setValidMoves([])
      return
    }
    
    // If no square selected, try to select the clicked piece
    if (piece && piece.color === gameState.currentTurn) {
      setSelectedSquare(position)
      setValidMoves(getValidMoves(gameState, position))
    }
  }, [gameState, selectedSquare, validMoves, isAIMode, isAIThinking, animatingPiece, ANIMATION_DURATION])

  const resetGame = useCallback(() => {
    setGameState(createInitialGameState())
    setSelectedSquare(null)
    setValidMoves([])
    setIsAIThinking(false)
    setAnimatingPiece(null)
  }, [])

  const toggleAIMode = useCallback(() => {
    setIsAIMode(prev => !prev)
    resetGame()
  }, [resetGame])

  const handleDifficultySelect = useCallback((newDifficulty: Difficulty) => {
    setDifficulty(newDifficulty)
    resetGame()
  }, [resetGame])

  const lastMove = gameState.moveHistory.length > 0 
    ? gameState.moveHistory[gameState.moveHistory.length - 1] 
    : null

  const difficultyLabels: Record<Difficulty, string> = {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  }

  const difficultyColors: Record<Difficulty, string> = {
    easy: 'text-green-400',
    medium: 'text-yellow-400',
    hard: 'text-red-400',
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start justify-center p-4">
      <div className="flex flex-col items-center gap-4">
        <ChessBoard
          board={gameState.board}
          selectedSquare={selectedSquare}
          validMoves={validMoves}
          lastMove={lastMove}
          onSquareClick={handleSquareClick}
          animatingPiece={animatingPiece}
        />
        
        {/* AI Thinking Indicator */}
        {isAIThinking && (
          <div className="flex items-center gap-2 text-muted-foreground animate-pulse">
            <Bot className="w-4 h-4" />
            <span>AI is thinking...</span>
          </div>
        )}
        
        {/* Game Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button 
            onClick={resetGame}
            variant="outline"
            className="gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Game
          </Button>

          <Button
            onClick={toggleAIMode}
            variant={isAIMode ? "default" : "outline"}
            className="gap-2"
          >
            {isAIMode ? (
              <>
                <Bot className="w-4 h-4" />
                Playing vs AI
              </>
            ) : (
              <>
                <Users className="w-4 h-4" />
                2 Players
              </>
            )}
          </Button>

          {isAIMode && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  Difficulty: <span className={difficultyColors[difficulty]}>{difficultyLabels[difficulty]}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  onClick={() => handleDifficultySelect('easy')}
                  className={cn(difficulty === 'easy' && 'bg-accent')}
                >
                  <span className="text-green-400 mr-2">Easy</span>
                  <span className="text-muted-foreground text-sm">- Beginner friendly</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleDifficultySelect('medium')}
                  className={cn(difficulty === 'medium' && 'bg-accent')}
                >
                  <span className="text-yellow-400 mr-2">Medium</span>
                  <span className="text-muted-foreground text-sm">- Balanced challenge</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleDifficultySelect('hard')}
                  className={cn(difficulty === 'hard' && 'bg-accent')}
                >
                  <span className="text-red-400 mr-2">Hard</span>
                  <span className="text-muted-foreground text-sm">- Expert level</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <GameInfo
        currentTurn={gameState.currentTurn}
        capturedPieces={gameState.capturedPieces}
        moveHistory={gameState.moveHistory}
        isCheck={gameState.isCheck}
        isCheckmate={gameState.isCheckmate}
        isStalemate={gameState.isStalemate}
        isAIMode={isAIMode}
        isAIThinking={isAIThinking}
      />
    </div>
  )
}
