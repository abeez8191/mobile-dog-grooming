import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { GroomerProfile } from './groomer-profile';
import { GroomerService } from '../../service/groomer-service';
import { Groomer } from '../../model/groomer.model';
import { AuthenticationService } from 'src/app/authentication/service/authentication-service';
import { DataStore } from 'src/app/data-store/data-store';

describe('GroomerProfile', () => {
  let component: GroomerProfile;
  let fixture: ComponentFixture<GroomerProfile>;
  let mockGroomerService: { getGroomer: ReturnType<typeof vi.fn> };
  let mockDataStore: {
    groomerId: ReturnType<typeof signal<number | undefined>>;
  };
  let mockAuthService: Record<string, unknown>;
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockActivatedRoute: Partial<ActivatedRoute>;

  const mockGroomer: Groomer = {
    id: 8,
    firstName: 'Sarah',
    lastName: 'Connor',
    email: 'sarah.connor@example.com',
    phoneNumber: '402-555-0101',
    availability: {} as Groomer['availability'],
    biography: 'Specializes in large breeds and anxious dogs.',
    photo: 'sarah.jpg',
    photoData: 'base64-image-data',
  };

  beforeEach(async () => {
    mockGroomerService = {
      getGroomer: vi.fn().mockReturnValue(of(mockGroomer)),
    };

    mockDataStore = {
      groomerId: signal(8),
    };

    mockAuthService = {};

    mockRouter = {
      navigate: vi.fn(),
    };

    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [GroomerProfile],
      providers: [
        { provide: GroomerService, useValue: mockGroomerService },
        { provide: DataStore, useValue: mockDataStore },
        { provide: AuthenticationService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GroomerProfile);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize groomer signal as undefined before ngOnInit', () => {
    expect(component.groomer()).toBeUndefined();
  });

  describe('ngOnInit', () => {
    it('should fetch groomer using dataStore.groomerId() and update the groomer signal', () => {
      fixture.detectChanges();

      expect(mockGroomerService.getGroomer).toHaveBeenCalledTimes(1);
      expect(mockGroomerService.getGroomer).toHaveBeenCalledWith(8);
      expect(component.groomer()).toEqual(mockGroomer);
    });

    it('should return early and not call getGroomer when dataStore.groomerId() is undefined', () => {
      mockDataStore.groomerId.set(undefined);

      fixture.detectChanges();

      expect(mockGroomerService.getGroomer).not.toHaveBeenCalled();
      expect(component.groomer()).toBeUndefined();
    });

    it('should keep groomer signal undefined and log the error when getGroomer fails', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const error = new Error('Failed to load groomer');
      mockGroomerService.getGroomer.mockReturnValue(throwError(() => error));

      fixture.detectChanges();

      expect(mockGroomerService.getGroomer).toHaveBeenCalledWith(8);
      expect(component.groomer()).toBeUndefined();
      expect(consoleSpy).toHaveBeenCalledWith(error);

      consoleSpy.mockRestore();
    });
  });

  describe('getAvailableDays', () => {
    it('should return all seven day keys in Sunday-to-Saturday order', () => {
      expect(component.getAvailableDays()).toEqual([
        'sun',
        'mon',
        'tue',
        'wed',
        'thu',
        'fri',
        'sat',
      ]);
    });
  });

  describe('editGroomer', () => {
    it('should navigate to relative "./edit" route passing groomerId in router state', () => {
      component.editGroomer();

      expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['./edit'], {
        state: { id: 8 },
        relativeTo: mockActivatedRoute,
      });
    });
  });

  describe('convert24HourTo12Hour', () => {
    it('should convert midnight (00:00) to 12:00 AM', () => {
      expect(component.convert24HourTo12Hour('00:00')).toBe('12:00 AM');
    });

    it('should convert morning times (e.g., 09:30) to AM without leading zero on the hour', () => {
      expect(component.convert24HourTo12Hour('09:30')).toBe('9:30 AM');
    });

    it('should convert noon (12:00) to 12:00 PM', () => {
      expect(component.convert24HourTo12Hour('12:00')).toBe('12:00 PM');
    });

    it('should convert afternoon and evening times (e.g., 13:15 and 23:45) to PM', () => {
      expect(component.convert24HourTo12Hour('13:15')).toBe('1:15 PM');
      expect(component.convert24HourTo12Hour('23:45')).toBe('11:45 PM');
    });
  });
});