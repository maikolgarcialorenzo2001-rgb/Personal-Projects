import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyPlaylist } from './my-playlist';

describe('MyPlaylist', () => {
  let component: MyPlaylist;
  let fixture: ComponentFixture<MyPlaylist>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyPlaylist],
    }).compileComponents();

    fixture = TestBed.createComponent(MyPlaylist);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
