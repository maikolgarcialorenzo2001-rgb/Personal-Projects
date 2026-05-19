import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class TermsService {
  private termsRead = false;

  setTermsRead(value: boolean) {
    this.termsRead = value;
  }

  hasReadTerms(): boolean {
    return this.termsRead;
  }
}

