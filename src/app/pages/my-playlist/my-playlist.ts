import { Component } from '@angular/core';
import { Header } from '../../components/header/header';
import { MoviesCard } from '../../components/movies-card/movies-card';
import { RouterLink } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { PlaylistService } from '../../services/playlist.service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-my-playlist',
  imports: [Header, MoviesCard, RouterLink],
  templateUrl: './my-playlist.html',
  styleUrl: './my-playlist.css',
})
export class MyPlaylist {
  constructor(
    public loginService: LoginService,
    public playlist: PlaylistService,
    public t8: TranslateService,
  ) {}
}
