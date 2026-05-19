import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MoviesPanel } from './movies-panel';

describe('MoviesPanel', () => {
  let component: MoviesPanel;
  let fixture: ComponentFixture<MoviesPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MoviesPanel],
    }).compileComponents();

    fixture = TestBed.createComponent(MoviesPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
