import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GroomerConsole } from './groomer-console';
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
  let component: GroomerConsole;
  let fixture: ComponentFixture<GroomerConsole>;
  let mockActivatedRoute: Partial<ActivatedRoute>;


  beforeEach(async () => {
    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [GroomerConsole],
      providers: [
          { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ]
    })
      .overrideComponent(GroomerConsole, {
        remove: { imports: [Console] },
        add: { imports: [MockConsole] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(GroomerConsole);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});