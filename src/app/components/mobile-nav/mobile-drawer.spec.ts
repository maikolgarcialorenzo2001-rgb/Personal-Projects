import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { MobileDrawer } from './mobile-drawer';
import { MobileNavService } from '../../services/mobile-nav.service';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';
import { vi } from 'vitest';

function createLoginServiceMock() {
  return {
    premiumStatus: vi.fn(() => false),
    showPremiumNotif: vi.fn(() => false),
    closePremiumNotif: vi.fn(),
    user: vi.fn(() => null),
  };
}

describe('MobileDrawer', () => {
  let component: MobileDrawer;
  let fixture: ComponentFixture<MobileDrawer>;
  let service: MobileNavService;

  function setup(isOpen = false) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [MobileDrawer],
      providers: [
        provideRouter([]),
        MobileNavService,
        { provide: LoginService, useFactory: createLoginServiceMock },
        TranslateService,
      ],
    });
    const f = TestBed.createComponent(MobileDrawer);
    const c = f.componentInstance;
    const s = TestBed.inject(MobileNavService);
    if (isOpen) s.open();
    f.detectChanges();
    return { fixture: f, component: c, service: s };
  }

  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('is hidden when closed', () => {
    const { fixture: f } = setup(false);
    const drawer = f.debugElement.query(By.css('[data-testid="drawer"]'));
    expect(drawer).toBeFalsy();
  });

  it('is visible when open', () => {
    const { fixture: f } = setup(true);
    const drawer = f.debugElement.query(By.css('[data-testid="drawer"]'));
    expect(drawer).toBeTruthy();
  });

  it('closes on backdrop click', () => {
    const { fixture: f, service: s } = setup(true);
    const backdrop = f.debugElement.query(By.css('[data-testid="backdrop"]'));
    backdrop.nativeElement.click();
    f.detectChanges();
    expect(s.isOpen()).toBe(false);
  });

  it('closes on Escape key', () => {
    const { service: s } = setup(true);
    expect(s.isOpen()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(s.isOpen()).toBe(false);
  });

  it('closes when a nav link is clicked', () => {
    const { fixture: f, service: s } = setup(true);
    const links = f.debugElement.queryAll(By.css('[data-testid="nav-link"]'));
    expect(links.length).toBeGreaterThan(0);
    links[0].nativeElement.click();
    f.detectChanges();
    expect(s.isOpen()).toBe(false);
  });

  it('shows My List link only when premium is active', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [MobileDrawer],
      providers: [
        provideRouter([]),
        MobileNavService,
        {
          provide: LoginService,
          useFactory: () => ({
            premiumStatus: vi.fn(() => true),
            showPremiumNotif: vi.fn(() => false),
            closePremiumNotif: vi.fn(),
            user: vi.fn(() => null),
          }),
        },
        TranslateService,
      ],
    });
    const f = TestBed.createComponent(MobileDrawer);
    TestBed.inject(MobileNavService).open();
    f.detectChanges();
    const myListLink = f.debugElement.query(By.css('[data-testid="nav-link-my-list"]'));
    expect(myListLink).toBeTruthy();
  });

  it('hides My List link when premium is not active', () => {
    const { fixture: f } = setup(true);
    const myListLink = f.debugElement.query(By.css('[data-testid="nav-link-my-list"]'));
    expect(myListLink).toBeFalsy();
  });
});
