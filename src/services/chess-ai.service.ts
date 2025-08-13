import { Injectable } from '@angular/core';
import { ChessService } from './chess.service';
import { GameState, Move, PieceColor, Difficulty, ChessPiece, PieceType } from '../models/chess.models';

@Injectable({
  providedIn: 'root'
})
export class ChessAIService {
  private pieceValues: Record<PieceType, number> = {
    pawn: 1,
    knight: 3,
    bishop: 3,
    rook: 5,
    queen: 9,
    king: 0
  };

  constructor(private chessService: ChessService) {}

  getBestMove(state: GameState, difficulty: Difficulty): Move | null {
    const possibleMoves = this.chessService.getAllPossibleMoves('black', state);
    if (possibleMoves.length === 0) return null;

    switch (difficulty) {
      case 'easy':
        return this.getRandomMove(possibleMoves);
      case 'medium':
        return this.getBestMoveWithMinimax(state, 2);
      case 'hard':
        return this.getBestMoveWithMinimax(state, 4);
      default:
        return this.getRandomMove(possibleMoves);
    }
  }

  private getRandomMove(moves: Move[]): Move {
    const randomIndex = Math.floor(Math.random() * moves.length);
    return moves[randomIndex];
  }

  private getBestMoveWithMinimax(state: GameState, depth: number): Move | null {
    const possibleMoves = this.chessService.getAllPossibleMoves('black', state);
    if (possibleMoves.length === 0) return null;

    let bestMove: Move | null = null;
    let bestValue = -Infinity;

    possibleMoves.forEach(move => {
      const newState = this.simulateMove(move, state);
      const value = this.minimax(newState, depth - 1, -Infinity, Infinity, false);
      
      if (value > bestValue) {
        bestValue = value;
        bestMove = move;
      }
    });

    return bestMove;
  }

  private minimax(state: GameState, depth: number, alpha: number, beta: number, maximizingPlayer: boolean): number {
    if (depth === 0 || state.status === 'checkmate' || state.status === 'stalemate') {
      return this.evaluatePosition(state);
    }

    const currentColor = maximizingPlayer ? 'black' : 'white';
    const possibleMoves = this.chessService.getAllPossibleMoves(currentColor, state);

    if (maximizingPlayer) {
      let maxEval = -Infinity;
      for (const move of possibleMoves) {
        const newState = this.simulateMove(move, state);
        const eval_ = this.minimax(newState, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, eval_);
        alpha = Math.max(alpha, eval_);
        if (beta <= alpha) break; // Alpha-beta pruning
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of possibleMoves) {
        const newState = this.simulateMove(move, state);
        const eval_ = this.minimax(newState, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, eval_);
        beta = Math.min(beta, eval_);
        if (beta <= alpha) break; // Alpha-beta pruning
      }
      return minEval;
    }
  }

  private simulateMove(move: Move, state: GameState): GameState {
    const newBoard = state.board.map(row => [...row]);
    const piece = newBoard[move.from.row][move.from.col]!;
    const capturedPiece = newBoard[move.to.row][move.to.col];

    // Execute move
    newBoard[move.to.row][move.to.col] = { ...piece, position: move.to, hasMoved: true };
    newBoard[move.from.row][move.from.col] = null;

    const newCapturedPieces = [...state.capturedPieces];
    if (capturedPiece) {
      newCapturedPieces.push(capturedPiece);
    }

    return {
      ...state,
      board: newBoard,
      currentPlayer: state.currentPlayer === 'white' ? 'black' : 'white',
      capturedPieces: newCapturedPieces,
      moveHistory: [...state.moveHistory, move]
    };
  }

  private evaluatePosition(state: GameState): number {
    if (state.status === 'checkmate') {
      return state.currentPlayer === 'black' ? -1000 : 1000;
    }

    if (state.status === 'stalemate' || state.status === 'draw') {
      return 0;
    }

    let score = 0;

    // Material evaluation
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece) {
          const value = this.pieceValues[piece.type];
          const positionValue = this.getPositionValue(piece, row, col);
          score += piece.color === 'black' ? value + positionValue : -(value + positionValue);
        }
      }
    }

    // Add mobility bonus
    const blackMoves = this.chessService.getAllPossibleMoves('black', state).length;
    const whiteMoves = this.chessService.getAllPossibleMoves('white', state).length;
    score += (blackMoves - whiteMoves) * 0.1;

    return score;
  }

  private getPositionValue(piece: ChessPiece, row: number, col: number): number {
    // Simplified position evaluation
    const centerBonus = Math.max(0, 2 - Math.abs(3.5 - row)) + Math.max(0, 2 - Math.abs(3.5 - col));
    
    switch (piece.type) {
      case 'pawn':
        return piece.color === 'white' ? (7 - row) * 0.1 : row * 0.1;
      case 'knight':
      case 'bishop':
        return centerBonus * 0.1;
      case 'king':
        // Kings prefer corners in endgame, center in opening
        return piece.color === 'white' ? row * 0.05 : (7 - row) * 0.05;
      default:
        return 0;
    }
  }
}