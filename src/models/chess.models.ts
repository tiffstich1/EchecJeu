export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  piece: ChessPiece;
  capturedPiece?: ChessPiece;
  isKingSideCastle?: boolean;
  isQueenSideCastle?: boolean;
  isEnPassant?: boolean;
  promotedTo?: PieceType;
}

export type PieceColor = 'white' | 'black';
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface ChessPiece {
  type: PieceType;
  color: PieceColor;
  position: Position;
  hasMoved?: boolean;
}

export interface GameState {
  board: (ChessPiece | null)[][];
  currentPlayer: PieceColor;
  status: GameStatus;
  moveHistory: Move[];
  capturedPieces: ChessPiece[];
  halfMoveClock: number;
  fullMoveNumber: number;
}