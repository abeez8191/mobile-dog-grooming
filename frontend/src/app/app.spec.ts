import { MediaMatcher } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { App } from './app';
import { LoginDialog } from './login-dialog/login-dialog';
import { DataStore } from './data-store/data-store';
import { AuthenticationService } from './authentication/service/authentication-service';
import { Banner } from './shared/components/banner/banner';

// Lightweight stub to isolate App from Banner's internal dependencies
@Component({
  selector: 'app-mat-banner',
  template: '',
})
class MockBanner {}

describe('App', () => {
  let component: App;
  let fixture: ComponentFixture<App>;

  let mockMediaQueryList: {
    matches: boolean;
    media: string;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
  let mockMediaMatcher: { matchMedia: ReturnType<typeof vi.fn> };
  let mockDialog: { open: ReturnType<typeof vi.fn> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockAuthService: { logout: ReturnType<typeof vi.fn> };
  let mockDataStore: {
    loginKey: ReturnType<typeof signal<string>>;
    isLoggedIn: ReturnType<typeof signal<boolean>>;
    isCustomer: ReturnType<typeof signal<boolean>>;
    isGroomer: ReturnType<typeof signal<boolean>>;
    isAdmin: ReturnType<typeof signal<boolean>>;
    resetStore: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockMediaQueryList = {
      matches: false,
      media: '(max-width: 750px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    mockMediaMatcher = {
      matchMedia: vi.fn().mockReturnValue(mockMediaQueryList),
    };

    mockDialog = {
      open: vi.fn().mockReturnValue({
        afterClosed: () => of(undefined),
      }),
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    mockAuthService = {
      logout: vi.fn(),
    };

    mockDataStore = {
      loginKey: signal('test-token-123'),
      isLoggedIn: signal(false),
      isCustomer: signal(false),
      isGroomer: signal(false),
      isAdmin: signal(false),
      resetStore: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: MediaMatcher, useValue: mockMediaMatcher },
        { provide: MatDialog, useValue: mockDialog },
        { provide: Router, useValue: mockRouter },
        { provide: AuthenticationService, useValue: mockAuthService },
        { provide: DataStore, useValue: mockDataStore },
      ],
    })
      .overrideComponent(App, {
        remove: { imports: [Banner] },
        add: { imports: [MockBanner] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(App);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('MediaMatcher and lifecycle', () => {
    it('should query "(max-width: 750px)", initialize isMobile, and register a change listener', () => {
      expect(mockMediaMatcher.matchMedia).toHaveBeenCalledWith('(max-width: 750px)');
      expect(component['isMobile']()).toBe(false);
      expect(mockMediaQueryList.addEventListener).toHaveBeenCalledWith(
        'change',
        expect.any(Function)
      );
    });

    it('should update isMobile signal when the media query change listener fires', () => {
      const listener = mockMediaQueryList.addEventListener.mock.calls[0][1] as () => void;

      mockMediaQueryList.matches = true;
      listener();

      expect(component['isMobile']()).toBe(true);
    });

    it('should remove the media query change listener on ngOnDestroy', () => {
      const registeredListener = mockMediaQueryList.addEventListener.mock.calls[0][1];

      fixture.destroy();

      expect(mockMediaQueryList.removeEventListener).toHaveBeenCalledWith(
        'change',
        registeredListener
      );
    });
  });

  describe('toggleNavBar', () => {
    it('should toggle the protected isOpen signal between false and true', () => {
      expect(component['isOpen']()).toBe(false);

      component.toggleNavBar();
      expect(component['isOpen']()).toBe(true);

      component.toggleNavBar();
      expect(component['isOpen']()).toBe(false);
    });
  });

  describe('openDialog', () => {
    it('should open LoginDialog and subscribe to afterClosed()', () => {
      const afterClosedSpy = vi.fn().mockReturnValue(of(true));
      mockDialog.open.mockReturnValue({ afterClosed: afterClosedSpy });

      component.openDialog();

      expect(mockDialog.open).toHaveBeenCalledTimes(1);
      expect(mockDialog.open).toHaveBeenCalledWith(LoginDialog);
      expect(afterClosedSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('logout', () => {
    it('should call authenticationService.logout, clear csrftoken cookie, reset store, and navigate home', () => {
      document.cookie = 'csrftoken=abc123; path=/;';
      mockAuthService.logout.mockReturnValue(of(void 0));

      component.logout();

      expect(mockAuthService.logout).toHaveBeenCalledWith({ key: 'test-token-123' });
      expect(document.cookie).not.toContain('csrftoken=abc123');
      expect(mockDataStore.resetStore).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should not reset store or navigate if logout fails', () => {
      mockAuthService.logout.mockReturnValue(
        throwError(() => new Error('Logout failed'))
      );

      expect(() => component.logout()).not.toThrow();
      expect(mockDataStore.resetStore).not.toHaveBeenCalled();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  describe('goToConsole', () => {
    it('should return early and not navigate when user is not logged in', () => {
      mockDataStore.isLoggedIn.set(false);
      mockDataStore.isCustomer.set(true);

      component.goToConsole();

      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it('should navigate to "/console/customer/profile" when logged in as a customer', () => {
      mockDataStore.isLoggedIn.set(true);
      mockDataStore.isCustomer.set(true);

      component.goToConsole();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/console/customer/profile']);
    });

    it('should navigate to "/console/groomer/profile" when logged in as a groomer', () => {
      mockDataStore.isLoggedIn.set(true);
      mockDataStore.isGroomer.set(true);

      component.goToConsole();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/console/groomer/profile']);
    });

    it('should navigate to "/console/admin/groomers" when logged in as an admin', () => {
      mockDataStore.isLoggedIn.set(true);
      mockDataStore.isAdmin.set(true);

      component.goToConsole();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/console/admin/groomers']);
    });
  });
});