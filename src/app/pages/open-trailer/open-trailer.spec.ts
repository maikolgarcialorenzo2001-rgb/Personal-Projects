import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OpenTrailer } from './open-trailer';

describe('OpenTrailer', () => {
  let component: OpenTrailer;
  let fixture: ComponentFixture<OpenTrailer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OpenTrailer],
    }).compileComponents();

    fixture = TestBed.createComponent(OpenTrailer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
