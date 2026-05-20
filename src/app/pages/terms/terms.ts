import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TermsService } from '../../services/terms-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  templateUrl: './terms.html',
  styleUrl: './terms.css',
})
export class Terms implements OnInit {
  private termsService = inject(TermsService);
  t8 = inject(TranslateService);

  ngOnInit() {
    this.termsService.setTermsRead(true);
  }
}
