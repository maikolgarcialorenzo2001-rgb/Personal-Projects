import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DesktopUserMenu } from './desktop-user-menu';

describe('DesktopUserMenu', () => {
  let component: DesktopUserMenu;
  let fixture: ComponentFixture<DesktopUserMenu>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DesktopUserMenu],
    }).compileComponents();

    fixture = TestBed.createComponent(DesktopUserMenu);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
