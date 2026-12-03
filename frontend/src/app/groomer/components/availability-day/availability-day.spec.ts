import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { AvailabilityDay } from './availability-day';

describe('AvailabilityDay', () => {
  let component: AvailabilityDay;
  let fixture: ComponentFixture<AvailabilityDay>;
  let parentControl: FormControl<string[]>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvailabilityDay],
    }).compileComponents();

    fixture = TestBed.createComponent(AvailabilityDay);
    component = fixture.componentInstance;

    parentControl = new FormControl<string[]>([], { nonNullable: true });
    fixture.componentRef.setInput('form', parentControl);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize default input and index signals before ngOnInit', () => {
    expect(component.day()).toBe('day');
    expect(component.startTimeIndex()).toBe(0);
    expect(component.endTimeIndex()).toBe(0);
  });

  describe('ngOnInit', () => {
    it('should initialize startTime and endTime to "N/A" when parent form control value is empty', () => {
      fixture.detectChanges();

      expect(component.startTime.value).toBe('N/A');
      expect(component.endTime.value).toBe('N/A');
    });

    it('should initialize startTime and endTime from existing parent form control values', () => {
      parentControl.setValue(['9:00 AM', '5:00 PM']);
      fixture.componentRef.setInput('day', 'Monday');

      fixture.detectChanges();

      expect(component.day()).toBe('Monday');
      expect(component.startTime.value).toBe('9:00 AM');
      expect(component.endTime.value).toBe('5:00 PM');
    });
  });

  describe('startTime and endTime valueChanges', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should update startTimeIndex and reset endTime when startTime is set before endTime is chosen', () => {
      component.startTime.setValue('9:00 AM');

      expect(component.startTimeIndex()).toBe(component.times.indexOf('9:00 AM'));
      expect(component.endTimeIndex()).toBe(0);
      expect(component.endTime.value).toBe('N/A');
      expect(parentControl.value).toEqual([]);
    });

    it('should update endTimeIndex and write [startTime, endTime] to parent form when both are valid', () => {
      component.startTime.setValue('9:00 AM');
      component.endTime.setValue('5:00 PM');

      expect(component.startTimeIndex()).toBe(component.times.indexOf('9:00 AM'));
      expect(component.endTimeIndex()).toBe(component.times.indexOf('5:00 PM'));
      expect(parentControl.value).toEqual(['9:00 AM', '5:00 PM']);
    });

    it('should update parent form when startTime changes to an earlier valid time while endTime is already set', () => {
      component.startTime.setValue('9:00 AM');
      component.endTime.setValue('5:00 PM');

      component.startTime.setValue('8:00 AM');

      expect(component.startTimeIndex()).toBe(component.times.indexOf('8:00 AM'));
      expect(component.endTime.value).toBe('5:00 PM');
      expect(parentControl.value).toEqual(['8:00 AM', '5:00 PM']);
    });

    it('should reset endTime to "N/A" and clear parent form when startTime is changed to equal or exceed endTime', () => {
      component.startTime.setValue('9:00 AM');
      component.endTime.setValue('1:00 PM');
      expect(parentControl.value).toEqual(['9:00 AM', '1:00 PM']);

      // Move startTime equal to endTime
      component.startTime.setValue('1:00 PM');

      expect(component.endTimeIndex()).toBe(0);
      expect(component.endTime.value).toBe('N/A');
      expect(parentControl.value).toEqual([]);
    });

    it('should reset endTime to "N/A" and clear parent form when startTime is changed to after endTime', () => {
      component.startTime.setValue('9:00 AM');
      component.endTime.setValue('1:00 PM');

      // Move startTime after endTime
      component.startTime.setValue('3:00 PM');

      expect(component.endTimeIndex()).toBe(0);
      expect(component.endTime.value).toBe('N/A');
      expect(parentControl.value).toEqual([]);
    });

    it('should not populate parent form when endTime is selected while startTime is still "N/A"', () => {
      component.endTime.setValue('5:00 PM');

      expect(component.startTimeIndex()).toBe(0);
      expect(component.endTimeIndex()).toBe(component.times.indexOf('5:00 PM'));
      expect(parentControl.value).toEqual([]);
    });
  });

  describe('ngOnDestroy', () => {
    it('should unsubscribe from startTime and endTime valueChanges on destroy', () => {
      fixture.detectChanges();

      component.startTime.setValue('9:00 AM');
      component.endTime.setValue('5:00 PM');
      expect(parentControl.value).toEqual(['9:00 AM', '5:00 PM']);

      fixture.destroy();

      // Subsequent control updates should no longer mutate parentControl
      component.startTime.setValue('10:00 AM');
      expect(parentControl.value).toEqual(['9:00 AM', '5:00 PM']);
    });
  });
});