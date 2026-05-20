import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MobileNav } from './mobile-nav';
import { MobileNavService } from '../../services/mobile-nav.service';

describe('MobileNav (hamburger button)', () => {
  let component: MobileNav;
  let fixture: ComponentFixture<MobileNav>;
  let service: MobileNavService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MobileNav],
      providers: [MobileNavService],
    });
    fixture = TestBed.createComponent(MobileNav);
    component = fixture.componentInstance;
    service = TestBed.inject(MobileNavService);
    fixture.detectChanges();
  });

  it('renders hamburger button', () => {
    const button = fixture.debugElement.query(By.css('[data-testid="hamburger"]'));
    expect(button).toBeTruthy();
    expect(button.nativeElement.getAttribute('aria-label')).toContain('Menu');
  });

  it('toggles service state on click', () => {
    expect(service.isOpen()).toBe(false);
    const button = fixture.debugElement.query(By.css('[data-testid="hamburger"]'));
    button.nativeElement.click();
    expect(service.isOpen()).toBe(true);
    button.nativeElement.click();
    expect(service.isOpen()).toBe(false);
  });
});
