import { Component, OnInit } from '@angular/core';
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
  constructor(
    private termsService: TermsService,
    public t8: TranslateService,
  ) {}

  ngOnInit() {
    this.termsService.setTermsRead(true);
  }
}
