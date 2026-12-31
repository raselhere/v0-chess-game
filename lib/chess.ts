export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
export type PieceColor = 'white' | 'black'

export interface Piece {
  type: PieceType
  color: PieceColor
  hasMoved?: boolean
}

export type Square = Piece | null
export type Board = Square[][]

export interface Position {
  row: number
  col: number
}

export interface Move {
  from: Position
  to: Position
  piece: Piece
  captured?: Piece
  isPromotion?: boolean
  isCastling?: boolean
  isEnPassant?: boolean
}

export interface GameState {
  board: Board
  currentTurn: PieceColor
  moveHistory: Move[]
  capturedPieces: { white: Piece[]; black: Piece[] }
  isCheck: boolean
  isCheckmate: boolean
  isStalemate: boolean
  enPassantTarget: Position | null
}

const PIECE_SYMBOLS: Record<PieceColor, Record<PieceType, string>> = {
  white: {
    king: '\u2654',
    queen: '\u2655',
    rook: '\u2656',
    bishop: '\u2657',
    knight: '\u2658',
    pawn: '\u2659',
  },
  black: {
    king: '\u265A',
    queen: '\u265B',
    rook: '\u265C',
    bishop: '\u265D',
    knight: '\u265E',
    pawn: '\u265F',
  },
}

export function getPieceSymbol(piece: Piece): string {
  return PIECE_SYMBOLS[piece.color][piece.type]
}

export function createInitialBoard(): Board {
  const board: Board = Array(8).fill(null).map(() => Array(8).fill(null))
  
  const backRow: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']
  
  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRow[col], color: 'black' }
    board[1][col] = { type: 'pawn', color: 'black' }
    board[6][col] = { type: 'pawn', color: 'white' }
    board[7][col] = { type: backRow[col], color: 'white' }
  }
  
  return board
}

export function createInitialGameState(): GameState {
  return {
    board: createInitialBoard(),
    currentTurn: 'white',
    moveHistory: [],
    capturedPieces: { white: [], black: [] },
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    enPassantTarget: null,
  }
}

function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8
}

function findKing(board: Board, color: PieceColor): Position | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col]
      if (piece?.type === 'king' && piece.color === color) {
        return { row, col }
      }
    }
  }
  return null
}

function isSquareAttacked(board: Board, pos: Position, byColor: PieceColor): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col]
      if (piece && piece.color === byColor) {
        const moves = getRawMoves(board, { row, col }, null, false)
        if (moves.some(m => m.row === pos.row && m.col === pos.col)) {
          return true
        }
      }
    }
  }
  return false
}

function getRawMoves(board: Board, from: Position, enPassantTarget: Position | null, checkCastling: boolean): Position[] {
  const piece = board[from.row][from.col]
  if (!piece) return []
  
  const moves: Position[] = []
  const { row, col } = from
  const color = piece.color
  const enemyColor = color === 'white' ? 'black' : 'white'
  
  const addMove = (r: number, c: number) => {
    if (isInBounds(r, c)) {
      const target = board[r][c]
      if (!target || target.color !== color) {
        moves.push({ row: r, col: c })
      }
    }
  }
  
  const addSlidingMoves = (directions: [number, number][]) => {
    for (const [dr, dc] of directions) {
      let r = row + dr
      let c = col + dc
      while (isInBounds(r, c)) {
        const target = board[r][c]
        if (!target) {
          moves.push({ row: r, col: c })
        } else {
          if (target.color !== color) {
            moves.push({ row: r, col: c })
          }
          break
        }
        r += dr
        c += dc
      }
    }
  }
  
  switch (piece.type) {
    case 'pawn': {
      const direction = color === 'white' ? -1 : 1
      const startRow = color === 'white' ? 6 : 1
      
      if (isInBounds(row + direction, col) && !board[row + direction][col]) {
        moves.push({ row: row + direction, col })
        if (row === startRow && !board[row + 2 * direction][col]) {
          moves.push({ row: row + 2 * direction, col })
        }
      }
      
      for (const dc of [-1, 1]) {
        const newCol = col + dc
        if (isInBounds(row + direction, newCol)) {
          const target = board[row + direction][newCol]
          if (target && target.color === enemyColor) {
            moves.push({ row: row + direction, col: newCol })
          }
          if (enPassantTarget && enPassantTarget.row === row + direction && enPassantTarget.col === newCol) {
            moves.push({ row: row + direction, col: newCol })
          }
        }
      }
      break
    }
    
    case 'knight': {
      const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
      for (const [dr, dc] of knightMoves) {
        addMove(row + dr, col + dc)
      }
      break
    }
    
    case 'bishop':
      addSlidingMoves([[-1, -1], [-1, 1], [1, -1], [1, 1]])
      break
    
    case 'rook':
      addSlidingMoves([[-1, 0], [1, 0], [0, -1], [0, 1]])
      break
    
    case 'queen':
      addSlidingMoves([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]])
      break
    
    case 'king': {
      const kingMoves = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
      for (const [dr, dc] of kingMoves) {
        addMove(row + dr, col + dc)
      }
      
      if (checkCastling && !piece.hasMoved && !isSquareAttacked(board, from, enemyColor)) {
        const kingRow = color === 'white' ? 7 : 0
        
        const kingsideRook = board[kingRow][7]
        if (kingsideRook?.type === 'rook' && !kingsideRook.hasMoved) {
          if (!board[kingRow][5] && !board[kingRow][6]) {
            if (!isSquareAttacked(board, { row: kingRow, col: 5 }, enemyColor) &&
                !isSquareAttacked(board, { row: kingRow, col: 6 }, enemyColor)) {
              moves.push({ row: kingRow, col: 6 })
            }
          }
        }
        
        const queensideRook = board[kingRow][0]
        if (queensideRook?.type === 'rook' && !queensideRook.hasMoved) {
          if (!board[kingRow][1] && !board[kingRow][2] && !board[kingRow][3]) {
            if (!isSquareAttacked(board, { row: kingRow, col: 2 }, enemyColor) &&
                !isSquareAttacked(board, { row: kingRow, col: 3 }, enemyColor)) {
              moves.push({ row: kingRow, col: 2 })
            }
          }
        }
      }
      break
    }
  }
  
  return moves
}

export function getValidMoves(state: GameState, from: Position): Position[] {
  const piece = state.board[from.row][from.col]
  if (!piece || piece.color !== state.currentTurn) return []
  
  const rawMoves = getRawMoves(state.board, from, state.enPassantTarget, true)
  
  return rawMoves.filter(to => {
    const newBoard = simulateMove(state.board, from, to, state.enPassantTarget)
    const kingPos = findKing(newBoard, piece.color)
    if (!kingPos) return false
    const enemyColor = piece.color === 'white' ? 'black' : 'white'
    return !isSquareAttacked(newBoard, kingPos, enemyColor)
  })
}

function simulateMove(board: Board, from: Position, to: Position, enPassantTarget: Position | null): Board {
  const newBoard = board.map(row => [...row])
  const piece = newBoard[from.row][from.col]
  if (!piece) return newBoard
  
  if (piece.type === 'pawn' && enPassantTarget && 
      to.row === enPassantTarget.row && to.col === enPassantTarget.col) {
    const capturedRow = piece.color === 'white' ? to.row + 1 : to.row - 1
    newBoard[capturedRow][to.col] = null
  }
  
  if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
    const isKingside = to.col > from.col
    const rookFromCol = isKingside ? 7 : 0
    const rookToCol = isKingside ? 5 : 3
    newBoard[to.row][rookToCol] = newBoard[to.row][rookFromCol]
    newBoard[to.row][rookFromCol] = null
  }
  
  newBoard[to.row][to.col] = { ...piece, hasMoved: true }
  newBoard[from.row][from.col] = null
  
  return newBoard
}

export function makeMove(state: GameState, from: Position, to: Position): GameState {
  const piece = state.board[from.row][from.col]
  if (!piece) return state
  
  const captured = state.board[to.row][to.col]
  const newBoard = simulateMove(state.board, from, to, state.enPassantTarget)
  
  let isEnPassant = false
  if (piece.type === 'pawn' && state.enPassantTarget &&
      to.row === state.enPassantTarget.row && to.col === state.enPassantTarget.col) {
    isEnPassant = true
  }
  
  const isCastling = piece.type === 'king' && Math.abs(to.col - from.col) === 2
  
  const isPromotion = piece.type === 'pawn' && (to.row === 0 || to.row === 7)
  if (isPromotion) {
    newBoard[to.row][to.col] = { type: 'queen', color: piece.color, hasMoved: true }
  }
  
  let newEnPassantTarget: Position | null = null
  if (piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
    newEnPassantTarget = { row: (from.row + to.row) / 2, col: from.col }
  }
  
  const newCaptured = { ...state.capturedPieces }
  if (captured) {
    newCaptured[captured.color] = [...newCaptured[captured.color], captured]
  } else if (isEnPassant) {
    const enemyColor = piece.color === 'white' ? 'black' : 'white'
    newCaptured[enemyColor] = [...newCaptured[enemyColor], { type: 'pawn', color: enemyColor }]
  }
  
  const move: Move = {
    from,
    to,
    piece,
    captured: captured || (isEnPassant ? { type: 'pawn', color: piece.color === 'white' ? 'black' : 'white' } : undefined),
    isPromotion,
    isCastling,
    isEnPassant,
  }
  
  const nextTurn = state.currentTurn === 'white' ? 'black' : 'white'
  
  const kingPos = findKing(newBoard, nextTurn)
  const enemyColor = nextTurn === 'white' ? 'black' : 'white'
  const isCheck = kingPos ? isSquareAttacked(newBoard, kingPos, enemyColor) : false
  
  let hasValidMoves = false
  outer: for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = newBoard[row][col]
      if (p && p.color === nextTurn) {
        const tempState: GameState = {
          ...state,
          board: newBoard,
          currentTurn: nextTurn,
          enPassantTarget: newEnPassantTarget,
        }
        const moves = getValidMoves(tempState, { row, col })
        if (moves.length > 0) {
          hasValidMoves = true
          break outer
        }
      }
    }
  }
  
  return {
    board: newBoard,
    currentTurn: nextTurn,
    moveHistory: [...state.moveHistory, move],
    capturedPieces: newCaptured,
    isCheck,
    isCheckmate: isCheck && !hasValidMoves,
    isStalemate: !isCheck && !hasValidMoves,
    enPassantTarget: newEnPassantTarget,
  }
}

export function getMoveNotation(move: Move, moveIndex: number): string {
  const files = 'abcdefgh'
  const ranks = '87654321'
  
  const toSquare = `${files[move.to.col]}${ranks[move.to.row]}`
  
  if (move.isCastling) {
    return move.to.col > move.from.col ? 'O-O' : 'O-O-O'
  }
  
  let notation = ''
  
  if (move.piece.type !== 'pawn') {
    const pieceLetters: Record<PieceType, string> = {
      king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: ''
    }
    notation += pieceLetters[move.piece.type]
  } else if (move.captured) {
    notation += files[move.from.col]
  }
  
  if (move.captured) {
    notation += 'x'
  }
  
  notation += toSquare
  
  if (move.isPromotion) {
    notation += '=Q'
  }
  
  return notation
}

// AI Implementation

export type Difficulty = 'easy' | 'medium' | 'hard'

const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
}

// Position tables for piece-square evaluation
const PAWN_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
]

const KNIGHT_TABLE = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
]

const BISHOP_TABLE = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
]

const ROOK_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
]

const QUEEN_TABLE = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
]

const KING_TABLE = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
]

const POSITION_TABLES: Record<PieceType, number[][]> = {
  pawn: PAWN_TABLE,
  knight: KNIGHT_TABLE,
  bishop: BISHOP_TABLE,
  rook: ROOK_TABLE,
  queen: QUEEN_TABLE,
  king: KING_TABLE,
}

function getPiecePositionValue(piece: Piece, row: number, col: number): number {
  const table = POSITION_TABLES[piece.type]
  // Flip the table for black pieces
  const r = piece.color === 'white' ? row : 7 - row
  return table[r][col]
}

function evaluateBoard(board: Board, color: PieceColor): number {
  let score = 0
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col]
      if (piece) {
        const value = PIECE_VALUES[piece.type] + getPiecePositionValue(piece, row, col)
        if (piece.color === color) {
          score += value
        } else {
          score -= value
        }
      }
    }
  }
  
  return score
}

export interface AIMove {
  from: Position
  to: Position
  score: number
}

export function getAllValidMoves(state: GameState, color: PieceColor): AIMove[] {
  const moves: AIMove[] = []
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col]
      if (piece && piece.color === color) {
        const from = { row, col }
        const tempState = { ...state, currentTurn: color }
        const validMoves = getValidMoves(tempState, from)
        
        for (const to of validMoves) {
          moves.push({ from, to, score: 0 })
        }
      }
    }
  }
  
  return moves
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  aiColor: PieceColor
): number {
  if (depth === 0 || state.isCheckmate || state.isStalemate) {
    if (state.isCheckmate) {
      return isMaximizing ? -100000 : 100000
    }
    if (state.isStalemate) {
      return 0
    }
    return evaluateBoard(state.board, aiColor)
  }
  
  const currentColor = isMaximizing ? aiColor : (aiColor === 'white' ? 'black' : 'white')
  const moves = getAllValidMoves(state, currentColor)
  
  if (isMaximizing) {
    let maxEval = -Infinity
    for (const move of moves) {
      const newState = makeMove(state, move.from, move.to)
      const evaluation = minimax(newState, depth - 1, alpha, beta, false, aiColor)
      maxEval = Math.max(maxEval, evaluation)
      alpha = Math.max(alpha, evaluation)
      if (beta <= alpha) break
    }
    return maxEval
  } else {
    let minEval = Infinity
    for (const move of moves) {
      const newState = makeMove(state, move.from, move.to)
      const evaluation = minimax(newState, depth - 1, alpha, beta, true, aiColor)
      minEval = Math.min(minEval, evaluation)
      beta = Math.min(beta, evaluation)
      if (beta <= alpha) break
    }
    return minEval
  }
}

export function getAIMove(state: GameState, difficulty: Difficulty): AIMove | null {
  const aiColor = state.currentTurn
  const moves = getAllValidMoves(state, aiColor)
  
  if (moves.length === 0) return null
  
  // Determine search depth based on difficulty
  const depths: Record<Difficulty, number> = {
    easy: 1,
    medium: 2,
    hard: 3,
  }
  
  const depth = depths[difficulty]
  
  // For easy mode, add some randomness
  if (difficulty === 'easy') {
    // 40% chance to make a random move
    if (Math.random() < 0.4) {
      return moves[Math.floor(Math.random() * moves.length)]
    }
  }
  
  // Evaluate all moves
  for (const move of moves) {
    const newState = makeMove(state, move.from, move.to)
    move.score = minimax(newState, depth - 1, -Infinity, Infinity, false, aiColor)
  }
  
  // Sort moves by score (best first)
  moves.sort((a, b) => b.score - a.score)
  
  // For medium difficulty, sometimes pick a suboptimal move
  if (difficulty === 'medium' && moves.length > 1 && Math.random() < 0.2) {
    const topMoves = moves.slice(0, Math.min(3, moves.length))
    return topMoves[Math.floor(Math.random() * topMoves.length)]
  }
  
  // Return the best move
  return moves[0]
}
