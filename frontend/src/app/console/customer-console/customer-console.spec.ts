import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomerConsole } from './customer-console';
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

describe('CustomerConsole', () => {
  let component: CustomerConsole;
  let fixture: ComponentFixture<CustomerConsole>;
  let mockActivatedRoute: Partial<ActivatedRoute>;


  beforeEach(async () => {
    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [CustomerConsole],
      providers: [
          { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ]
    })
      .overrideComponent(CustomerConsole, {
        remove: { imports: [Console] },
        add: { imports: [MockConsole] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(CustomerConsole);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
