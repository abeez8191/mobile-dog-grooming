import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, RouterLink, RouterOutlet } from '@angular/router';

import { Console } from './console';

@Component({
  selector: 'app-dummy-child',
  template: '<p>Dummy Route Content</p>',
})
class DummyChildComponent {}

describe('Console', () => {
  let component: Console;
  let fixture: ComponentFixture<Console>;
  let router: Router;

  const mockNavItems = [
    { label: 'Customers', path: 'customers' },
    { label: 'Groomers', path: 'groomers' },
    { label: 'Services', path: 'services' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Console],
      providers: [
        provideRouter([
          { path: 'customers', component: DummyChildComponent },
          { path: 'groomers', component: DummyChildComponent },
          { path: 'services', component: DummyChildComponent },
        ]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Console);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('title', 'Admin Console');
    fixture.componentRef.setInput('navItems', mockNavItems);
  });

  it('should create the component and inject ActivatedRoute', () => {
    expect(component).toBeTruthy();
    expect(component.activatedRoute).toBeTruthy();
  });

  it('should render the title inside the h1 element', () => {
    fixture.detectChanges();

    const heading: HTMLElement = fixture.nativeElement.querySelector('.title h1');
    expect(heading).toBeTruthy();
    expect(heading.textContent?.trim()).toBe('Admin Console');
  });

  it('should update the rendered h1 when the title input signal changes', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('title', 'Groomer Portal');
    fixture.detectChanges();

    const heading: HTMLElement = fixture.nativeElement.querySelector('.title h1');
    expect(heading.textContent?.trim()).toBe('Groomer Portal');
  });

  it('should render a mat-list-item anchor for each entry in navItems', () => {
    fixture.detectChanges();

    const links: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('mat-nav-list.side_bar a[mat-list-item]')
    );

    expect(links.length).toBe(3);
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Customers',
      'Groomers',
      'Services',
    ]);
  });

  it('should bind RouterLink paths to each nav item', () => {
    fixture.detectChanges();

    const linkDebugEls = fixture.debugElement.queryAll(By.directive(RouterLink));
    const routerLinks = linkDebugEls.map((de) => de.injector.get(RouterLink));

    expect(routerLinks.length).toBe(3);
    expect(routerLinks[0].href).toBe('/customers');
    expect(routerLinks[1].href).toBe('/groomers');
    expect(routerLinks[2].href).toBe('/services');
  });

  it('should apply the "active-link" class to the active route and render child content in router-outlet', async () => {
    fixture.detectChanges();

    await router.navigate(['/groomers']);
    fixture.detectChanges();
    await fixture.whenStable();

    const links: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('mat-nav-list.side_bar a[mat-list-item]')
    );

    expect(links[0].classList.contains('active-link')).toBe(false);
    expect(links[1].classList.contains('active-link')).toBe(true);
    expect(links[2].classList.contains('active-link')).toBe(false);

    const outlet = fixture.debugElement.query(By.directive(RouterOutlet));
    expect(outlet).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.display').textContent).toContain(
      'Dummy Route Content'
    );
  });

  it('should render no list items when navItems is empty', () => {
    fixture.componentRef.setInput('navItems', []);
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll(
      'mat-nav-list.side_bar a[mat-list-item]'
    );
    expect(links.length).toBe(0);
  });
});