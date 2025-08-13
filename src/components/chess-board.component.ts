import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ChessService } from '../services/chess.service';
import { ChessAIService } from '../services/chess-ai.service';
import { GameState, Position, ChessPiece, Difficulty } from '../models/chess.models';

@Component({
  selector: 'app-chess-board',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="chess-container">
      <div class="game-header">
        <h1>🏁 Echec </h1>
        <div class="game-info">
          <div class="status-display">
            <span class="current-player" [class.white]="gameState.currentPlayer === 'white'" [class.black]="gameState.currentPlayer === 'black'">
              {{ gameState.currentPlayer === 'white' ? 'Enao zao' : 'IA zao' }}
            </span>
            <span class="game-status" [ngClass]="'status-' + gameState.status">{{ getStatusText() }}</span>
          </div>
          <div class="controls">
            <select class="difficulty-select" [(ngModel)]="selectedDifficulty" [disabled]="gameState.currentPlayer === 'black'">
              <option value="easy">🐣 Mora</option>
              <option value="medium">🤔 salasalany</option>
              <option value="hard">🔥 sarotra</option>
            </select>
            <button class="reset-btn" (click)="resetGame()">🔄 Lalao Vaovao</button>
          </div>
        </div>
      </div>

      <div class="game-board-container">
        <div class="captured-pieces captured-black">
          <h3></h3>
          <div class="pieces-row">
            <span *ngFor="let piece of getCapturedPieces('black')" class="captured-piece">
              {{ chessService.getPieceSymbol(piece) }}
            </span>
          </div>
        </div>

        <div class="chess-board" 
             (dragover)="onDragOver($event)" 
             (drop)="onDrop($event)">
          <div *ngFor="let row of gameState.board; let rowIndex = index" class="board-row">
            <div *ngFor="let piece of row; let colIndex = index" 
                 class="square" 
                 [class.light]="(rowIndex + colIndex) % 2 === 0"
                 [class.dark]="(rowIndex + colIndex) % 2 === 1"
                 [class.selected]="isSquareSelected(rowIndex, colIndex)"
                 [class.valid-move]="isValidMoveSquare(rowIndex, colIndex)"
                 [class.last-move]="isLastMoveSquare(rowIndex, colIndex)"
                 (click)="onSquareClick(rowIndex, colIndex)">
              <div *ngIf="piece" 
                   class="piece" 
                   [class.draggable]="canMovePiece(piece)"
                   [draggable]="canMovePiece(piece)"
                   (dragstart)="onDragStart($event, rowIndex, colIndex)">
                {{ chessService.getPieceSymbol(piece) }}
              </div>
              <div class="square-label">{{ getSquareLabel(rowIndex, colIndex) }}</div>
            </div>
          </div>
        </div>

        <div class="captured-pieces captured-white">
          <h3></h3>
          <div class="pieces-row">
            <span *ngFor="let piece of getCapturedPieces('white')" class="captured-piece">
              {{ chessService.getPieceSymbol(piece) }}
            </span>
          </div>
        </div>
      </div>

      <div class="move-history">
        <h3>Fizotran'ny lalao</h3>
        <div class="moves-container">
          <div *ngFor="let move of gameState.moveHistory; let i = index" class="move-item">
            <span class="move-number">{{ Math.floor(i / 2) + 1 }}{{ i % 2 === 0 ? '.' : '...' }}</span>
            <span class="move-text">{{ formatMove(move) }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .chess-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
    }

    .game-header {
      text-align: center;
      margin-bottom: 30px;
      color: white;
    }

    .game-header h1 {
      font-size: 2.5rem;
      margin-bottom: 20px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
    }

    .game-info {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 30px;
      flex-wrap: wrap;
    }

    .status-display {
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: center;
    }

    .current-player {
      font-size: 1.2rem;
      font-weight: bold;
      padding: 8px 16px;
      border-radius: 20px;
      text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
    }

    .current-player.white {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      color: #333;
    }

    .current-player.black {
      background: linear-gradient(135deg, #434343 0%, #000000 100%);
      color: white;
    }

    .game-status {
      font-weight: bold;
      padding: 4px 12px;
      border-radius: 15px;
      font-size: 0.9rem;
    }

    .status-playing { background: #4CAF50; color: white; }
    .status-check { background: #FF9800; color: white; }
    .status-checkmate { background: #F44336; color: white; }
    .status-stalemate { background: #9E9E9E; color: white; }

    .controls {
      display: flex;
      gap: 15px;
      align-items: center;
    }

    .difficulty-select {
      padding: 8px 12px;
      border-radius: 8px;
      border: none;
      background: white;
      font-size: 1rem;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .reset-btn {
      padding: 10px 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 1rem;
      font-weight: bold;
      transition: transform 0.2s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }

    .reset-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.2);
    }

    .game-board-container {
      display: flex;
      justify-content: center;
      align-items: flex-start;
      gap: 30px;
      margin-bottom: 30px;
    }

    .chess-board {
      display: grid;
      grid-template-rows: repeat(8, 60px);
      border: 4px solid #8B4513;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 8px 16px rgba(0,0,0,0.3);
      background: white;
    }

    .board-row {
      display: grid;
      grid-template-columns: repeat(8, 60px);
    }

    .square {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .square.light {
      background: #F0D9B5;
    }

    .square.dark {
      background: #B58863;
    }

    .square.selected {
      background: #FFEB3B !important;
      box-shadow: inset 0 0 0 3px #FF9800;
    }

    .square.valid-move {
      position: relative;
    }

    .square.valid-move::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 20px;
      height: 20px;
      background: #4CAF50;
      border-radius: 50%;
      opacity: 0.7;
    }

    .square.last-move {
      background: #BFFF00 !important;
      box-shadow: inset 0 0 0 2px #9ACD32;
    }

    .piece {
      font-size: 2.5rem;
      cursor: pointer;
      user-select: none;
      transition: transform 0.2s ease;
      text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
      z-index: 10;
    }

    .piece:hover {
      transform: scale(1.1);
    }

    .piece.draggable {
      cursor: grab;
    }

    .piece.draggable:active {
      cursor: grabbing;
    }

    .square-label {
      position: absolute;
      bottom: 2px;
      right: 2px;
      font-size: 0.7rem;
      color: rgba(0,0,0,0.4);
      font-weight: bold;
    }

    .captured-pieces {
      background: rgba(255,255,255,0.9);
      padding: 15px;
      border-radius: 8px;
      min-height: 100px;
      width: 150px;
      box-shadow: 0 4px 8px rgba(0,0,0,0.2);
    }

    .captured-pieces h3 {
      margin-top: 0;
      margin-bottom: 10px;
      color: #333;
      text-align: center;
    }

    .pieces-row {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      justify-content: center;
    }

    .captured-piece {
      font-size: 1.8rem;
      text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
    }

    .move-history {
      background: rgba(255,255,255,0.9);
      padding: 20px;
      border-radius: 8px;
      max-width: 600px;
      margin: 0 auto;
      box-shadow: 0 4px 8px rgba(0,0,0,0.2);
    }

    .move-history h3 {
      margin-top: 0;
      color: #333;
      text-align: center;
    }

    .moves-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 5px;
      max-height: 200px;
      overflow-y: auto;
    }

    .move-item {
      display: flex;
      gap: 8px;
      padding: 4px 8px;
      border-radius: 4px;
      background: rgba(0,0,0,0.05);
    }

    .move-number {
      font-weight: bold;
      color: #666;
      min-width: 30px;
    }

    .move-text {
      color: #333;
    }

    @media (max-width: 768px) {
      .chess-board {
        grid-template-rows: repeat(8, 45px);
      }

      .board-row {
        grid-template-columns: repeat(8, 45px);
      }

      .piece {
        font-size: 2rem;
      }

      .game-board-container {
        flex-direction: column;
        align-items: center;
      }

      .captured-pieces {
        width: auto;
        min-width: 300px;
      }
    }
  `]
})
export class ChessBoardComponent implements OnInit, OnDestroy {
  gameState!: GameState;
  selectedSquare: Position | null = null;
  validMoves: Position[] = [];
  selectedDifficulty: Difficulty = 'medium';
  Math = Math;
  
  private subscription!: Subscription;

  constructor(
    public chessService: ChessService,
    private aiService: ChessAIService
  ) {}

  ngOnInit(): void {
    this.subscription = this.chessService.gameState$.subscribe(state => {
      this.gameState = state;
      
      if (state.currentPlayer === 'black' && state.status === 'playing') {
        setTimeout(() => this.makeAIMove(), 1000);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onSquareClick(row: number, col: number): void {
    if (this.gameState.currentPlayer !== 'white' || this.gameState.status !== 'playing') {
      return;
    }

    const clickedPosition = { row, col };

    if (this.selectedSquare) {
      if (this.isValidMoveSquare(row, col)) {
        const success = this.chessService.makeMove(this.selectedSquare, clickedPosition);
        if (success) {
          this.clearSelection();
        }
      } else if (this.canMovePiece(this.gameState.board[row][col])) {
        this.selectSquare(clickedPosition);
      } else {
        this.clearSelection();
      }
    } else if (this.canMovePiece(this.gameState.board[row][col])) {
      this.selectSquare(clickedPosition);
    }
  }

  onDragStart(event: DragEvent, row: number, col: number): void {
    if (!this.canMovePiece(this.gameState.board[row][col])) {
      event.preventDefault();
      return;
    }
    
    this.selectSquare({ row, col });
    event.dataTransfer?.setData('text/plain', `${row},${col}`);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const target = event.target as HTMLElement;
    const square = target.closest('.square');
    
    if (!square || !this.selectedSquare) return;

    const rect = square.getBoundingClientRect();
    const boardRect = square.closest('.chess-board')?.getBoundingClientRect();
    
    if (!boardRect) return;

    const col = Math.floor((rect.left - boardRect.left) / 60);
    const row = Math.floor((rect.top - boardRect.top) / 60);

    if (this.isValidMoveSquare(row, col)) {
      this.chessService.makeMove(this.selectedSquare, { row, col });
    }
    
    this.clearSelection();
  }

  private selectSquare(position: Position): void {
    this.selectedSquare = position;
    const piece = this.gameState.board[position.row][position.col];
    if (piece) {
      const moves = this.chessService.getValidMoves(piece, this.gameState);
      this.validMoves = moves.map(move => move.to);
    }
  }

  private clearSelection(): void {
    this.selectedSquare = null;
    this.validMoves = [];
  }

  private async makeAIMove(): Promise<void> {
    const bestMove = this.aiService.getBestMove(this.gameState, this.selectedDifficulty);
    if (bestMove) {
      this.chessService.makeMove(bestMove.from, bestMove.to);
    }
  }

  canMovePiece(piece: ChessPiece | null): boolean {
    return piece !== null && 
           piece.color === this.gameState.currentPlayer && 
           this.gameState.status === 'playing';
  }

  isSquareSelected(row: number, col: number): boolean {
    return this.selectedSquare !== null && 
           this.selectedSquare.row === row && 
           this.selectedSquare.col === col;
  }

  isValidMoveSquare(row: number, col: number): boolean {
    return this.validMoves.some(move => move.row === row && move.col === col);
  }

  isLastMoveSquare(row: number, col: number): boolean {
    if (this.gameState.moveHistory.length === 0) return false;
    const lastMove = this.gameState.moveHistory[this.gameState.moveHistory.length - 1];
    return (lastMove.from.row === row && lastMove.from.col === col) ||
           (lastMove.to.row === row && lastMove.to.col === col);
  }

  getSquareLabel(row: number, col: number): string {
    if (row === 7 && col === 0) return 'a1';
    if (row === 7 && col === 7) return 'h1';
    if (row === 0 && col === 0) return 'a8';
    if (row === 0 && col === 7) return 'h8';
    return '';
  }

  getCapturedPieces(color: 'white' | 'black'): ChessPiece[] {
    return this.gameState.capturedPieces.filter(piece => piece.color === color);
  }

  getStatusText(): string {
    switch (this.gameState.status) {
      case 'playing': return 'Mbola mandeha ny lalao';
      case 'check': return 'Check!';
      case 'checkmate': return `Checkmate! ${this.gameState.currentPlayer === 'white' ? 'Mainty' : 'Fotsy'} no naharesy!`;
      case 'stalemate': return 'Stalemate - Mitovy!';
      case 'draw': return 'Mitovy noho ny fitsipika 50 fihetsika!';
      default: return '';
    }
  }

  formatMove(move: any): string {
    const fromSquare = String.fromCharCode(97 + move.from.col) + (8 - move.from.row);
    const toSquare = String.fromCharCode(97 + move.to.col) + (8 - move.to.row);
    return `${fromSquare}-${toSquare}`;
  }

  resetGame(): void {
    this.chessService.resetGame();
    this.clearSelection();
  }
}