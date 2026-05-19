import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoadingBar } from './components/loading-bar/loading-bar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoadingBar],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
}
