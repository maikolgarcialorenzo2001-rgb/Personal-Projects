import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-desktop-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './desktop-nav.html',
  styleUrl: './desktop-nav.css',
})
export class DesktopNav {
  constructor(
    public loginService: LoginService,
    public t8: TranslateService,
  ) {}
}
