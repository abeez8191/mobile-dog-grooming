import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { SelectDog } from './select-dog';
import { Dog } from 'src/app/customer/model/customer.model';

describe('SelectDog', () => {
  let component: SelectDog;
  let fixture: ComponentFixture<SelectDog>;

  const mockDogs: Dog[] = [
    {
      id: 1,
      name: 'Buddy',
      breed: 'Golden Retriever',
      owner_id: 10,
      notes: [],
    },
    {
      id: 2,
      name: 'Bella',
      breed: 'Poodle',
      owner_id: 10,
      notes: [],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectDog],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectDog);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('dogs', mockDogs);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the required dogs input signal and log on ngOnInit', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    fixture.detectChanges();

    expect(component.dogs()).toEqual(mockDogs);
    expect(consoleSpy).toHaveBeenCalledWith('Passed in dogs: ', mockDogs);

    consoleSpy.mockRestore();
  });

  describe('selectDog', () => {
    it('should emit the selected Dog on the dog output', () => {
      const dogSpy = vi.fn();
      component.dog.subscribe(dogSpy);

      component.selectDog(mockDogs[1]);

      expect(dogSpy).toHaveBeenCalledTimes(1);
      expect(dogSpy).toHaveBeenCalledWith(mockDogs[1]);
    });
  });

  describe('goBack', () => {
    it('should emit on the back output', () => {
      const backSpy = vi.fn();
      component.back.subscribe(backSpy);

      component.goBack();

      expect(backSpy).toHaveBeenCalledTimes(1);
    });
  });
});