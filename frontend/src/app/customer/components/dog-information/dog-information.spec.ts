import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { DogInformation } from './dog-information';
import { Dog } from '../../model/customer.model';
import { BannerService } from 'src/app/shared/components/banner/banner.service';

describe('DogInformation', () => {
  let component: DogInformation;
  let fixture: ComponentFixture<DogInformation>;
  let mockBannerService: { open: ReturnType<typeof vi.fn> };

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
    mockBannerService = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DogInformation],
      providers: [
        { provide: BannerService, useValue: mockBannerService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DogInformation);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('dogs', [...mockDogs]);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize formIsReady as false before ngOnInit', () => {
    expect(component.formIsReady()).toBe(false);
  });

  describe('ngOnInit', () => {
    it('should build dogList FormArray from dogs input and set formIsReady to true', () => {
      fixture.detectChanges();

      expect(component.formIsReady()).toBe(true);
      expect(component.dogList.length).toBe(2);
      expect(component.dogListControls.length).toBe(2);
      expect(component.dogList.value).toEqual([
        { id: 1, name: 'Buddy', breed: 'Golden Retriever' },
        { id: 2, name: 'Bella', breed: 'Poodle' },
      ]);
      expect(component.dogList.valid).toBe(true);
    });

    it('should initialize an empty dogList FormArray when dogs input is empty', () => {
      fixture.componentRef.setInput('dogs', []);
      fixture.detectChanges();

      expect(component.formIsReady()).toBe(true);
      expect(component.dogList.length).toBe(0);
      expect(component.dogList.valid).toBe(true);
    });
  });

  describe('addDog and deleteDog', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should append a new invalid FormGroup without an id on addDog()', () => {
      component.addDog();

      expect(component.dogList.length).toBe(3);
      const addedGroup = component.dogListControls[2];
      expect(addedGroup.value).toEqual({ name: '', breed: '' });
      expect(addedGroup.get('name')?.hasError('required')).toBe(true);
      expect(addedGroup.get('breed')?.hasError('required')).toBe(true);
      expect(component.dogList.invalid).toBe(true);
    });

    it('should remove the FormGroup at the specified index on deleteDog()', () => {
      component.deleteDog(0);

      expect(component.dogList.length).toBe(1);
      expect(component.dogList.value).toEqual([
        { id: 2, name: 'Bella', breed: 'Poodle' },
      ]);
    });
  });

  describe('save', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should emit createDogs with dogList value when the form is valid', () => {
      const createDogsSpy = vi.fn();
      component.createDogs.subscribe(createDogsSpy);

      component.addDog();
      component.dogListControls[2].setValue({
        name: 'Charlie',
        breed: 'Labrador',
      });

      component.save();

      expect(createDogsSpy).toHaveBeenCalledTimes(1);
      expect(createDogsSpy).toHaveBeenCalledWith([
        { id: 1, name: 'Buddy', breed: 'Golden Retriever' },
        { id: 2, name: 'Bella', breed: 'Poodle' },
        { name: 'Charlie', breed: 'Labrador' },
      ]);
      expect(mockBannerService.open).not.toHaveBeenCalled();
    });

    it('should open a warning banner and not emit createDogs when the form is invalid', () => {
      const createDogsSpy = vi.fn();
      component.createDogs.subscribe(createDogsSpy);

      component.addDog(); // Leaves name and breed empty/invalid
      component.save();

      expect(createDogsSpy).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledTimes(1);
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Information missing. Please make sure you filled out all the form',
        {
          icon: 'warning_outline',
          warning: true,
          timeout: 10000,
        }
      );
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