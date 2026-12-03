import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ListGroomers } from './list-groomers';
import { GroomerService } from '../../service/groomer-service';
import { Groomer } from '../../model/groomer.model';
import { GroomerOverview } from '../../components/groomer-overview/groomer-overview';

// Lightweight stub for child component to isolate ListGroomers
@Component({
  selector: 'app-groomer-overview',
  template: '',
})
class MockGroomerOverview {
  groomer = input<Groomer>();
}

describe('ListGroomers', () => {
  let component: ListGroomers;
  let fixture: ComponentFixture<ListGroomers>;
  let mockGroomerService: { getGroomers: ReturnType<typeof vi.fn> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockActivatedRoute: Partial<ActivatedRoute>;

  const mockGroomers: Groomer[] = [
    {
      id: 1,
      firstName: 'Sarah',
      lastName: 'Connor',
      email: 'sarah.connor@example.com',
      phoneNumber: '402-555-0101',
      availability: {} as Groomer['availability'],
      biography: 'Specializes in large breeds and anxious dogs.',
      photo: 'sarah.jpg',
      photoData: 'base64-image-data-1',
    },
    {
      id: 2,
      firstName: 'Marcus',
      lastName: 'Vance',
      email: 'marcus.vance@example.com',
      phoneNumber: '402-555-0102',
      availability: {} as Groomer['availability'],
      biography: 'Certified master groomer with 8 years of experience.',
      photo: 'marcus.jpg',
      photoData: 'base64-image-data-2',
    },
  ];

  beforeEach(async () => {
    mockGroomerService = {
      getGroomers: vi.fn().mockReturnValue(of(mockGroomers)),
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [ListGroomers],
      providers: [
        { provide: GroomerService, useValue: mockGroomerService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
    })
      .overrideComponent(ListGroomers, {
        remove: { imports: [GroomerOverview] },
        add: { imports: [MockGroomerOverview] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ListGroomers);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize groomers as empty and isLoading as true before ngOnInit', () => {
    expect(component.groomers()).toEqual([]);
    expect(component.isLoading()).toBe(true);
  });

  describe('ngOnInit', () => {
    it('should load groomers and set isLoading to false', () => {
      fixture.detectChanges();

      expect(mockGroomerService.getGroomers).toHaveBeenCalledTimes(1);
      expect(component.groomers()).toEqual(mockGroomers);
      expect(component.isLoading()).toBe(false);
    });

    it('should log an error and keep groomers empty when getGroomers fails', () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      const error = new Error('Failed to fetch groomers');
      mockGroomerService.getGroomers.mockReturnValue(throwError(() => error));

      fixture.detectChanges();

      expect(consoleErrorSpy).toHaveBeenCalledWith(error);
      expect(component.groomers()).toEqual([]);
      expect(component.isLoading()).toBe(true);

      consoleErrorSpy.mockRestore();
    });
  });

  describe('addGroomer', () => {
    it('should navigate to relative "add" route using ActivatedRoute', () => {
      component.addGroomer();

      expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['add'], {
        relativeTo: mockActivatedRoute,
      });
    });
  });

  describe('removeGroomer', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should remove the groomer matching the given id', () => {
      component.removeGroomer(1);

      expect(component.groomers().length).toBe(1);
      expect(component.groomers()[0].id).toBe(2);
    });

    it('should leave groomers unchanged if no groomer matches the given id', () => {
      component.removeGroomer(999);

      expect(component.groomers()).toEqual(mockGroomers);
    });
  });
});