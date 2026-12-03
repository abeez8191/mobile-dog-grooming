import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminConsole } from './admin-console';
import { Component, input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Console } from 'src/app/shared/components/console/console';

@Component({
  selector: 'app-console',
  template: '',
})
class MockConsole {
  navItems = input<{label: string, path: string}[]>()
  title = input<string>()
}

describe('AdminConsole', () => {
  let component: AdminConsole;
  let fixture: ComponentFixture<AdminConsole>;
  let mockActivatedRoute: Partial<ActivatedRoute>;


  beforeEach(async () => {
    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [AdminConsole],
      providers: [
          { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ]
    })
      .overrideComponent(AdminConsole, {
        remove: { imports: [Console] },
        add: { imports: [MockConsole] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminConsole);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
