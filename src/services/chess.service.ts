import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ChessPiece, Position, Move, GameState, PieceColor, PieceType, GameStatus } from '../models/chess.models';

@Injectable({
  providedIn: 'root'
})
export class ChessService {
  private gameStateSubject = new BehaviorSubject<GameState>(this.initializeGame());
  public gameState$ = this.gameStateSubject.asObservable();

  private pieceSymbols: Record<PieceColor, Record<PieceType, string>> = {
    white: {
      king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙'
    },
    black: {
      king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟'
    }
  };

  constructor() {}

  initializeGame(): GameState {
    const board: (ChessPiece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
    
    // Place pieces
    const pieces: { type: PieceType; positions: number[] }[] = [
      { type: 'rook', positions: [0, 7] },
      { type: 'knight', positions: [1, 6] },
      { type: 'bishop', positions: [2, 5] },
      { type: 'queen', positions: [3] },
      { type: 'king', positions: [4] }
    ];

    // Place black pieces
    pieces.forEach(({ type, positions }) => {
      positions.forEach(col => {
        board[0][col] = { type, color: 'black', position: { row: 0, col } };
      });
    });

    // Place black pawns
    for (let col = 0; col < 8; col++) {
      board[1][col] = { type: 'pawn', color: 'black', position: { row: 1, col } };
    }

    // Place white pawns
    for (let col = 0; col < 8; col++) {
      board[6][col] = { type: 'pawn', color: 'white', position: { row: 6, col } };
    }

    // Place white pieces
    pieces.forEach(({ type, positions }) => {
      positions.forEach(col => {
        board[7][col] = { type, color: 'white', position: { row: 7, col } };
      });
    });

    return {
      board,
      currentPlayer: 'white',
      status: 'playing',
      moveHistory: [],
      capturedPieces: [],
      halfMoveClock: 0,
      fullMoveNumber: 1
    };
  }

  resetGame(): void {
    this.gameStateSubject.next(this.initializeGame());
  }

  getPieceSymbol(piece: ChessPiece): string {
    return this.pieceSymbols[piece.color][piece.type];
  }

  makeMove(from: Position, to: Position): boolean {
    const currentState = this.gameStateSubject.value;
    const piece = currentState.board[from.row][from.col];

    if (!piece || piece.color !== currentState.currentPlayer) {
      return false;
    }

    if (!this.isValidMove(from, to, currentState)) {
      return false;
    }

    const newState = this.executeMove(from, to, currentState);
    this.gameStateSubject.next(newState);
    return true;
  }

  isValidMove(from: Position, to: Position, state: GameState): boolean {
    const piece = state.board[from.row][from.col];
    if (!piece) return false;

    const validMoves = this.getValidMoves(piece, state);
    return validMoves.some(move => move.to.row === to.row && move.to.col === to.col);
  }

  getValidMoves(piece: ChessPiece, state: GameState): Move[] {
    const moves: Move[] = [];
    const { row, col } = piece.position;

    switch (piece.type) {
      case 'pawn':
        moves.push(...this.getPawnMoves(piece, state));
        break;
      case 'rook':
        moves.push(...this.getRookMoves(piece, state));
        break;
      case 'knight':
        moves.push(...this.getKnightMoves(piece, state));
        break;
      case 'bishop':
        moves.push(...this.getBishopMoves(piece, state));
        break;
      case 'queen':
        moves.push(...this.getQueenMoves(piece, state));
        break;
      case 'king':
        moves.push(...this.getKingMoves(piece, state));
        break;
    }

    return moves.filter(move => !this.wouldBeInCheck(move, state));
  }

  private getPawnMoves(piece: ChessPiece, state: GameState): Move[] {
    const moves: Move[] = [];
    const { row, col } = piece.position;
    const direction = piece.color === 'white' ? -1 : 1;
    const startRow = piece.color === 'white' ? 6 : 1;

    // Forward moves
    if (this.isInBounds(row + direction, col) && !state.board[row + direction][col]) {
      moves.push({ from: piece.position, to: { row: row + direction, col }, piece });
      
      // Double move from starting position
      if (row === startRow && !state.board[row + 2 * direction][col]) {
        moves.push({ from: piece.position, to: { row: row + 2 * direction, col }, piece });
      }
    }

    // Captures
    [-1, 1].forEach(dc => {
      const newRow = row + direction;
      const newCol = col + dc;
      if (this.isInBounds(newRow, newCol)) {
        const targetPiece = state.board[newRow][newCol];
        if (targetPiece && targetPiece.color !== piece.color) {
          moves.push({ 
            from: piece.position, 
            to: { row: newRow, col: newCol }, 
            piece,
            capturedPiece: targetPiece 
          });
        }
      }
    });

    return moves;
  }

  private getRookMoves(piece: ChessPiece, state: GameState): Move[] {
    return this.getSlidingMoves(piece, state, [
      [-1, 0], [1, 0], [0, -1], [0, 1]
    ]);
  }

  private getBishopMoves(piece: ChessPiece, state: GameState): Move[] {
    return this.getSlidingMoves(piece, state, [
      [-1, -1], [-1, 1], [1, -1], [1, 1]
    ]);
  }

  private getQueenMoves(piece: ChessPiece, state: GameState): Move[] {
    return this.getSlidingMoves(piece, state, [
      [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]
    ]);
  }

  private getKnightMoves(piece: ChessPiece, state: GameState): Move[] {
    const moves: Move[] = [];
    const { row, col } = piece.position;
    const knightMoves = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]
    ];

    knightMoves.forEach(([dr, dc]) => {
      const newRow = row + dr;
      const newCol = col + dc;
      if (this.isInBounds(newRow, newCol)) {
        const targetPiece = state.board[newRow][newCol];
        if (!targetPiece || targetPiece.color !== piece.color) {
          moves.push({
            from: piece.position,
            to: { row: newRow, col: newCol },
            piece,
            capturedPiece: targetPiece || undefined
          });
        }
      }
    });

    return moves;
  }

  private getKingMoves(piece: ChessPiece, state: GameState): Move[] {
    const moves: Move[] = [];
    const { row, col } = piece.position;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const newRow = row + dr;
        const newCol = col + dc;
        if (this.isInBounds(newRow, newCol)) {
          const targetPiece = state.board[newRow][newCol];
          if (!targetPiece || targetPiece.color !== piece.color) {
            moves.push({
              from: piece.position,
              to: { row: newRow, col: newCol },
              piece,
              capturedPiece: targetPiece || undefined
            });
          }
        }
      }
    }

    return moves;
  }

  private getSlidingMoves(piece: ChessPiece, state: GameState, directions: number[][]): Move[] {
    const moves: Move[] = [];
    const { row, col } = piece.position;

    directions.forEach(([dr, dc]) => {
      for (let i = 1; i < 8; i++) {
        const newRow = row + dr * i;
        const newCol = col + dc * i;
        
        if (!this.isInBounds(newRow, newCol)) break;
        
        const targetPiece = state.board[newRow][newCol];
        if (!targetPiece) {
          moves.push({ from: piece.position, to: { row: newRow, col: newCol }, piece });
        } else {
          if (targetPiece.color !== piece.color) {
            moves.push({ 
              from: piece.position, 
              to: { row: newRow, col: newCol }, 
              piece,
              capturedPiece: targetPiece 
            });
          }
          break;
        }
      }
    });

    return moves;
  }

  private executeMove(from: Position, to: Position, state: GameState): GameState {
    const newBoard = state.board.map(row => [...row]);
    const piece = newBoard[from.row][from.col]!;
    const capturedPiece = newBoard[to.row][to.col];

    // Move piece
    newBoard[to.row][to.col] = { ...piece, position: to, hasMoved: true };
    newBoard[from.row][from.col] = null;

    const newCapturedPieces = [...state.capturedPieces];
    if (capturedPiece) {
      newCapturedPieces.push(capturedPiece);
    }

    const move: Move = {
      from,
      to,
      piece,
      capturedPiece: capturedPiece || undefined
    };

    const newState: GameState = {
      board: newBoard,
      currentPlayer: state.currentPlayer === 'white' ? 'black' : 'white',
      status: 'playing',
      moveHistory: [...state.moveHistory, move],
      capturedPieces: newCapturedPieces,
      halfMoveClock: capturedPiece || piece.type === 'pawn' ? 0 : state.halfMoveClock + 1,
      fullMoveNumber: state.currentPlayer === 'black' ? state.fullMoveNumber + 1 : state.fullMoveNumber
    };

    // Check for check/checkmate
    newState.status = this.getGameStatus(newState);
    
    return newState;
  }

  private isInCheck(color: PieceColor, state: GameState): boolean {
    const king = this.findKing(color, state);
    if (!king) return false;

    return this.isSquareAttacked(king.position, color === 'white' ? 'black' : 'white', state);
  }

  private isSquareAttacked(position: Position, attackingColor: PieceColor, state: GameState): boolean {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece && piece.color === attackingColor) {
          const moves = this.getValidMovesWithoutCheckFilter(piece, state);
          if (moves.some(move => move.to.row === position.row && move.to.col === position.col)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private findKing(color: PieceColor, state: GameState): ChessPiece | null {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece && piece.type === 'king' && piece.color === color) {
          return piece;
        }
      }
    }
    return null;
  }

  private wouldBeInCheck(move: Move, state: GameState): boolean {
    const newBoard = state.board.map(row => [...row]);
    newBoard[move.to.row][move.to.col] = { ...move.piece, position: move.to };
    newBoard[move.from.row][move.from.col] = null;

    const testState = { ...state, board: newBoard };
    return this.isInCheck(move.piece.color, testState);
  }

  private getValidMovesWithoutCheckFilter(piece: ChessPiece, state: GameState): Move[] {
    switch (piece.type) {
      case 'pawn': return this.getPawnMoves(piece, state);
      case 'rook': return this.getRookMoves(piece, state);
      case 'knight': return this.getKnightMoves(piece, state);
      case 'bishop': return this.getBishopMoves(piece, state);
      case 'queen': return this.getQueenMoves(piece, state);
      case 'king': return this.getKingMoves(piece, state);
      default: return [];
    }
  }

  private getGameStatus(state: GameState): GameStatus {
    const currentPlayerInCheck = this.isInCheck(state.currentPlayer, state);
    const hasValidMoves = this.hasValidMoves(state.currentPlayer, state);

    if (currentPlayerInCheck) {
      if (!hasValidMoves) {
        return 'checkmate';
      }
      return 'check';
    }

    if (!hasValidMoves) {
      return 'stalemate';
    }

    if (state.halfMoveClock >= 100) {
      return 'draw';
    }

    return 'playing';
  }

  private hasValidMoves(color: PieceColor, state: GameState): boolean {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece && piece.color === color) {
          const validMoves = this.getValidMoves(piece, state);
          if (validMoves.length > 0) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private isInBounds(row: number, col: number): boolean {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }

  getAllPossibleMoves(color: PieceColor, state: GameState): Move[] {
    const moves: Move[] = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece && piece.color === color) {
          moves.push(...this.getValidMoves(piece, state));
        }
      }
    }
    return moves;
  }
}