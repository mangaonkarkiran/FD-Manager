import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { DepositsService } from '../../features/deposits/deposits.service';
import { PageHeaderComponent } from './page-header.component';

@Component({
  standalone: true,
  imports: [PageHeaderComponent],
  template: `
    <app-page-header context="overview" title="Overview">
      <button id="projected-header-control" type="button">Profile</button>
    </app-page-header>
  `,
})
class PageHeaderProjectionHostComponent {}

describe('PageHeaderComponent', () => {
  let fixture: ComponentFixture<PageHeaderComponent>;
  let session: jasmine.SpyObj<AuthSessionService>;
  let deposits: jasmine.SpyObj<DepositsService>;
  let router: Router;

  beforeEach(() => {
    session = jasmine.createSpyObj<AuthSessionService>('AuthSessionService', [
      'signOut',
    ]);
    session.signOut.and.resolveTo();
    deposits = jasmine.createSpyObj<DepositsService>('DepositsService', [
      'reset',
    ]);

    TestBed.configureTestingModule({
      imports: [PageHeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: session },
        { provide: DepositsService, useValue: deposits },
        { provide: MatSnackBar, useValue: { open: jasmine.createSpy('open') } },
      ],
    });

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('context', 'overview');
    fixture.componentRef.setInput('title', 'Overview');
    fixture.detectChanges();
  });

  it('shows only Reports and Settings links in every page menu', () => {
    const expectedItems = [
      { label: 'Reports', route: '/reports' },
      { label: 'Settings', route: '/settings' },
    ];
    expect(fixture.componentInstance.menuItems).toEqual(expectedItems);

    fixture.componentRef.setInput('context', 'reports');
    fixture.detectChanges();
    expect(fixture.componentInstance.menuItems).toEqual(expectedItems);

    fixture.componentRef.setInput('context', 'settings');
    fixture.detectChanges();
    expect(fixture.componentInstance.menuItems).toEqual(expectedItems);
  });

  it('renders page-specific controls beside the overflow menu', () => {
    const hostFixture = TestBed.createComponent(PageHeaderProjectionHostComponent);
    hostFixture.detectChanges();

    expect(
      hostFixture.nativeElement.querySelector(
        '.page-header-actions #projected-header-control',
      ),
    ).not.toBeNull();
  });

  it('keeps overview header to the menu and shows add on deposit pages', () => {
    const header = fixture.nativeElement as HTMLElement;
    expect(header.querySelector('[aria-label="More actions for Overview"]')).not.toBeNull();
    expect(header.querySelector('[aria-label="Profile and settings"]')).toBeNull();
    expect(header.querySelector('[aria-label="Notifications"]')).toBeNull();

    fixture.componentRef.setInput('context', 'deposits');
    fixture.detectChanges();

    expect(header.querySelector('[aria-label="Add fixed deposit"]')).not.toBeNull();
    expect(header.querySelector('[aria-label="Profile and settings"]')).toBeNull();
    expect(header.querySelector('[aria-label="Notifications"]')).toBeNull();
  });

  it('clears the session and returns to sign in on logout', async () => {
    await fixture.componentInstance.logOut();

    expect(session.signOut).toHaveBeenCalled();
    expect(deposits.reset).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/auth']);
  });
});
