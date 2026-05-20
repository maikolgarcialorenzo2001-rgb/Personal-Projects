import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoadingBar } from './components/loading-bar/loading-bar';
import { MobileDrawer } from './components/mobile-nav/mobile-drawer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoadingBar, MobileDrawer],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
}
