import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { MobileNav } from './mobile-nav';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';
import { signal } from '@angular/core';

function createLoginMock() {
  return {
    premiumStatus: signal(false),
    user: signal(null),
  };
}

function setup(isOpen = false) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [MobileNav],
    providers: [
      provideRouter([]),
      { provide: LoginService, useFactory: createLoginMock },
      TranslateService,
    ],
  });
  const fixture = TestBed.createComponent(MobileNav);
  const component = fixture.componentInstance;
  component.isOpen = isOpen;
  fixture.detectChanges();
  return { fixture, component };
}

describe('MobileNav', () => {
  afterEach(() => { document.body.style.overflow = ''; });

  it('renders hamburger button', () => {
    const { fixture } = setup();
    const btn = fixture.debugElement.query(By.css('[data-testid="hamburger"]'));
    expect(btn).toBeTruthy();
  });

  it('opens drawer on click', () => {
    const { fixture, component } = setup();
    fixture.debugElement.query(By.css('[data-testid="hamburger"]')).nativeElement.click();
    fixture.detectChanges();
    expect(component.isOpen).toBe(true);
    expect(fixture.debugElement.query(By.css('[data-testid="drawer"]'))).toBeTruthy();
  });

  it('closes on backdrop click', () => {
    const { fixture, component } = setup(true);
    fixture.debugElement.query(By.css('[data-testid="backdrop"]')).nativeElement.click();
    fixture.detectChanges();
    expect(component.isOpen).toBe(false);
  });

  it('closes on Escape', () => {
    const { component } = setup(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.isOpen).toBe(false);
  });

  it('closes on nav link click', () => {
    const { fixture, component } = setup(true);
    fixture.debugElement.queryAll(By.css('[data-testid="nav-link"]'))[0].nativeElement.click();
    fixture.detectChanges();
    expect(component.isOpen).toBe(false);
  });
});
