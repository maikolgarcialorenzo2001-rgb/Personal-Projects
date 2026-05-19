import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { OpenTrailer } from './pages/open-trailer/open-trailer';
import { Welcome } from './pages/welcome/welcome';
import { Login } from './pages/login/login';
import { MyPlaylist } from './pages/my-playlist/my-playlist';
import { Series } from './pages/series/series';
import { Movies } from './pages/movies/movies';
import { CreateAccount } from './pages/create-account/create-account';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { Terms } from './pages/terms/terms';
import { EditProfile } from './pages/edit-profile/edit-profile';
import { Settings } from './pages/settings/settings';
import { Anime } from './pages/anime/anime';
import { Cartoons } from './pages/cartoons/cartoons';
import { News } from './pages/news/new';
import { AuthGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: '', component: Welcome },
  { path: 'home', component: Home, canActivate: [AuthGuard] },
  { path: 'login', component: Login },
  { path: 'movies', component: Movies, canActivate: [AuthGuard] },
  { path: 'series', component: Series, canActivate: [AuthGuard] },
  { path: 'anime', component: Anime, canActivate: [AuthGuard] },
  { path: 'cartoons', component: Cartoons, canActivate: [AuthGuard] },
  { path: 'news', component: News, canActivate: [AuthGuard] },
  { path: 'my-playlist', component: MyPlaylist, canActivate: [AuthGuard] },
  { path: 'create-account', component: CreateAccount },
  { path: 'forgot-password', component: ForgotPassword },
  { path: 'create-account/:terms', component: Terms },
  { path: 'edit-profile', component: EditProfile, canActivate: [AuthGuard] },
  { path: 'settings', component: Settings, canActivate: [AuthGuard] },
  { path: 'open-trailer/:type/:id', component: OpenTrailer, canActivate: [AuthGuard] },
];
