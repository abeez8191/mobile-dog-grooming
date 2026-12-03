import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { SelectTime } from './select-time';
import { GroomerService } from 'src/app/groomer/service/groomer-service';
import { AvailabilitySlots } from 'src/app/groomer/model/groomer.model';
import { AvailabilityDay } from '../availability-day/availability-day';

// Lightweight stub to isolate SelectTime from AvailabilityDay's internal dependencies
@Component({
  selector: 'app-availability-day',
  template: '',
})
class MockAvailabilityDay {
  day = input.required<string>();
  availability = input.required<{date: string, times: string[][]}>();
  duration = input.required<number>();
}

describe('SelectTime', () => {
  let component: SelectTime;
  let fixture: ComponentFixture<SelectTime>;
  let mockGroomerService: {
    getPublicGroomerAvailability: ReturnType<typeof vi.fn>;
  };

  const mockAvailability: AvailabilitySlots = {
    mon: {
      date: '2026-12-07',
      times: [
        ['09:00', '10:00'],
        ['13:00', '14:00'],
      ],
    },
    wed: {
      date: '2026-12-09',
      times: [['10:30', '11:30']],
    },
    fri: {
      date: '2026-12-11',
      times: [['14:00', '15:00']],
    },
  };

  beforeEach(async () => {
    mockGroomerService = {
      getPublicGroomerAvailability: vi.fn().mockReturnValue(of(mockAvailability)),
    };

    await TestBed.configureTestingModule({
      imports: [SelectTime],
      providers: [
        { provide: GroomerService, useValue: mockGroomerService },
      ],
    })
      .overrideComponent(SelectTime, {
        remove: { imports: [AvailabilityDay] },
        add: { imports: [MockAvailabilityDay] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(SelectTime);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('groomerId', 7);
    fixture.componentRef.setInput('duration', 60);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize signals to default state before ngOnInit', () => {
    expect(component.isLoading()).toBe(true);
    expect(component.availability()).toEqual({});
    expect(component.date()).toBeInstanceOf(Date);
  });

  describe('ngOnInit', () => {
    it('should fetch initial groomer availability and set isLoading to false', () => {
      fixture.detectChanges();

      expect(mockGroomerService.getPublicGroomerAvailability).toHaveBeenCalledTimes(1);
      expect(mockGroomerService.getPublicGroomerAvailability).toHaveBeenCalledWith(7);
      expect(component.isLoading()).toBe(false);
      expect(component.availability()).toEqual(mockAvailability);
    });

    it('should leave availability empty if getPublicGroomerAvailability fails', () => {
      mockGroomerService.getPublicGroomerAvailability.mockReturnValue(
        throwError(() => new Error('Failed to load availability'))
      );

      expect(() => fixture.detectChanges()).not.toThrow();
      expect(component.availability()).toEqual({});
    });
  });

  describe('availability helper methods', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should return ordered days present in availability from getAvailableDays()', () => {
      expect(component.getAvailableDays()).toEqual([
        { date: '2026-12-07', key: 'mon' },
        { date: '2026-12-09', key: 'wed' },
        { date: '2026-12-11', key: 'fri' },
      ]);
    });

    it('should return the matching day object from getAvailabilityForDay()', () => {
      expect(component.getAvailabilityForDay('mon')).toEqual(mockAvailability.mon);
    });

    it('should return a default empty slot structure when day is missing in getAvailabilityForDay()', () => {
      expect(component.getAvailabilityForDay('sun')).toEqual({
        date: '',
        times: [[]],
      });
    });
  });

  describe('week navigation (getNextWeek, getLastWeek, updateDate)', () => {
    const baseDate = new Date('2026-12-02T12:00:00');
    const updatedAvailability: AvailabilitySlots = {
      tue: { date: '2026-12-15', times: [['09:00', '10:00']] },
    };

    beforeEach(() => {
      fixture.detectChanges();
      mockGroomerService.getPublicGroomerAvailability.mockClear();
      mockGroomerService.getPublicGroomerAvailability.mockReturnValue(
        of(updatedAvailability)
      );
      component.date.set(new Date(baseDate));
    });

    it('should advance date by 7 days and fetch updated availability on getNextWeek()', () => {
      component.getNextWeek();

      const expectedDate = new Date(baseDate);
      expectedDate.setDate(expectedDate.getDate() + 7);

      expect(component.date().getTime()).toBe(expectedDate.getTime());
      expect(mockGroomerService.getPublicGroomerAvailability).toHaveBeenCalledWith(
        7,
        expectedDate
      );
      expect(component.availability()).toEqual(updatedAvailability);
    });

    it('should move date back by 7 days and fetch updated availability on getLastWeek()', () => {
      component.getLastWeek();

      const expectedDate = new Date(baseDate);
      expectedDate.setDate(expectedDate.getDate() - 7);

      expect(component.date().getTime()).toBe(expectedDate.getTime());
      expect(mockGroomerService.getPublicGroomerAvailability).toHaveBeenCalledWith(
        7,
        expectedDate
      );
      expect(component.availability()).toEqual(updatedAvailability);
    });
  });

  describe('selectDate output', () => {
    it('should emit the selected Date on select output', () => {
      const selectSpy = vi.fn();
      component.select.subscribe(selectSpy);

      const chosenDate = new Date('2026-12-07T09:00:00');
      component.selectDate(chosenDate);

      expect(selectSpy).toHaveBeenCalledTimes(1);
      expect(selectSpy).toHaveBeenCalledWith(chosenDate);
    });
  });
});