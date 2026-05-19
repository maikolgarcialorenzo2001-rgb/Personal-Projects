import { Component } from '@angular/core';
import { LoadingService } from '../../services/loading.service';

@Component({
  selector: 'app-loading-bar',
  imports: [],
  templateUrl: './loading-bar.html',
})
export class LoadingBar {
  constructor(public loadingService: LoadingService) {}
}
