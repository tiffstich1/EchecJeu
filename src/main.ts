import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { ChessBoardComponent } from './components/chess-board.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ChessBoardComponent, FormsModule],
  template: `
    <app-chess-board></app-chess-board>
  `,
})
export class App {
  name = 'Chess Master';
}

bootstrapApplication(App);