import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { LoginService } from './login-service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  private loginService = inject(LoginService);
  private router = inject(Router);

  canActivate(): boolean | UrlTree {
    if (this.loginService.logedStatus()) {
      return true;
    }

    // Si todavía está cargando (primera visita, sesión no verificada),
    // redirigimos al welcome que se encarga del redirect si está logueado
    return this.router.parseUrl('/');
  }
}
