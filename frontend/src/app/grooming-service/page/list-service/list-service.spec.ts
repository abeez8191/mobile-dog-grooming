import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ListService } from './list-service';
import { ServicesService } from '../../service/services-service';
import { Service } from '../../model/services.model';

describe('ListService', () => {
  let component: ListService;
  let fixture: ComponentFixture<ListService>;
  let mockServicesService: {
    getServices: ReturnType<typeof vi.fn>;
    addService: ReturnType<typeof vi.fn>;
    updateService: ReturnType<typeof vi.fn>;
    deleteService: ReturnType<typeof vi.fn>;
  };

  const mockServices: Service[] = [
    { id: 1, name: 'Full Groom', price: 75, duration: 90 },
    { id: 2, name: 'Bath & Brush', price: 45, duration: 45 },
  ];

  beforeEach(async () => {
    mockServicesService = {
      getServices: vi.fn().mockReturnValue(of([...mockServices])),
      addService: vi.fn(),
      updateService: vi.fn(),
      deleteService: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ListService],
      providers: [
        { provide: ServicesService, useValue: mockServicesService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ListService);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize signals and default form state before ngOnInit', () => {
    expect(component.services()).toEqual([]);
    expect(component.editingIndex()).toBe(-1);
    expect(component.isLoading()).toBe(true);
    expect(component.serviceForm.value).toEqual({
      name: '',
      price: 0,
      duration: 0,
    });
    expect(component.serviceForm.invalid).toBe(true);
  });

  describe('ngOnInit', () => {
    it('should fetch services and set isLoading to false', () => {
      fixture.detectChanges();

      expect(mockServicesService.getServices).toHaveBeenCalledTimes(1);
      expect(component.services()).toEqual(mockServices);
      expect(component.isLoading()).toBe(false);
    });
  });

  describe('form validation', () => {
    it('should require a non-empty name', () => {
      component.serviceForm.patchValue({ name: '', price: 20, duration: 30 });
      expect(component.serviceForm.get('name')?.hasError('required')).toBe(true);
      expect(component.serviceForm.invalid).toBe(true);
    });

    it('should enforce price >= 0', () => {
      component.serviceForm.patchValue({ name: 'Nail Trim', price: -5, duration: 15 });
      expect(component.serviceForm.get('price')?.hasError('min')).toBe(true);
      expect(component.serviceForm.invalid).toBe(true);
    });

    it('should enforce duration between 0 and 240', () => {
      component.serviceForm.patchValue({ name: 'De-shedding', price: 50, duration: -1 });
      expect(component.serviceForm.get('duration')?.hasError('min')).toBe(true);

      component.serviceForm.patchValue({ name: 'De-shedding', price: 50, duration: 241 });
      expect(component.serviceForm.get('duration')?.hasError('max')).toBe(true);

      component.serviceForm.patchValue({ name: 'De-shedding', price: 50, duration: 240 });
      expect(component.serviceForm.valid).toBe(true);
    });
  });

  describe('addService, editService, and cancelEdit', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should append a blank draft service, reset the form, and set editingIndex on addService()', () => {
      component.addService();

      expect(component.services().length).toBe(3);
      expect(component.services()[2]).toEqual({
        name: '',
        price: 0,
        duration: 0,
      });
      expect(component.editingIndex()).toBe(2);
      expect(component.serviceForm.value).toEqual({
        name: '',
        price: 0,
        duration: 0,
      });
    });

    it('should populate serviceForm and set editingIndex on editService()', () => {
      component.editService(1);

      expect(component.editingIndex()).toBe(1);
      expect(component.serviceForm.value).toEqual({
        name: 'Bath & Brush',
        price: 45,
        duration: 45,
      });
      expect(component.serviceForm.valid).toBe(true);
    });

    it('should remove the draft row and reset editingIndex when cancelEdit() is called without an id', () => {
      component.addService();
      expect(component.services().length).toBe(3);

      component.cancelEdit();

      expect(component.services().length).toBe(2);
      expect(component.editingIndex()).toBe(-1);
    });

    it('should keep existing services intact and reset editingIndex when cancelEdit() is called with an id', () => {
      component.editService(0);

      component.cancelEdit(1);

      expect(component.services().length).toBe(2);
      expect(component.editingIndex()).toBe(-1);
    });
  });

  describe('saveService', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should not call addService or updateService when serviceForm is invalid', () => {
      component.addService();
      component.serviceForm.patchValue({ name: '', price: 30, duration: 30 });

      component.saveService();

      expect(mockServicesService.addService).not.toHaveBeenCalled();
      expect(mockServicesService.updateService).not.toHaveBeenCalled();
    });

    it('should call addService when saving a new service without an id and update the signal', () => {
      const createdService: Service = {
        id: 3,
        name: 'Teeth Brushing',
        price: 15,
        duration: 15,
      };
      mockServicesService.addService.mockReturnValue(of(createdService));

      component.addService();
      component.serviceForm.setValue({
        name: 'Teeth Brushing',
        price: 15,
        duration: 15,
      });
      component.saveService();

      expect(mockServicesService.addService).toHaveBeenCalledWith({
        name: 'Teeth Brushing',
        price: 15,
        duration: 15,
      });
      expect(component.services()[2]).toEqual(createdService);
      expect(component.editingIndex()).toBe(-1);
    });

    it('should call updateService when saving an existing service with an id and update the signal', () => {
      const updatedService: Service = {
        id: 1,
        name: 'Deluxe Full Groom',
        price: 95,
        duration: 120,
      };
      mockServicesService.updateService.mockReturnValue(of(updatedService));

      component.editService(0);
      component.serviceForm.setValue({
        name: 'Deluxe Full Groom',
        price: 95,
        duration: 120,
      });
      component.saveService(1);

      expect(mockServicesService.updateService).toHaveBeenCalledWith({
        id: 1,
        name: 'Deluxe Full Groom',
        price: 95,
        duration: 120,
      });
      expect(component.services()[0]).toEqual(updatedService);
      expect(component.editingIndex()).toBe(-1);
    });

    it('should keep editingIndex active if saveService fails', () => {
      mockServicesService.addService.mockReturnValue(
        throwError(() => new Error('Save failed'))
      );

      component.addService();
      component.serviceForm.setValue({
        name: 'Ear Cleaning',
        price: 12,
        duration: 10,
      });
      component.saveService();

      expect(component.editingIndex()).toBe(2);
    });
  });

  describe('deleteService', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should call deleteService and remove the matching service from the signal', () => {
      mockServicesService.deleteService.mockReturnValue(of(void 0));

      component.deleteService(1);

      expect(mockServicesService.deleteService).toHaveBeenCalledWith(1);
      expect(component.services().length).toBe(1);
      expect(component.services()[0].id).toBe(2);
    });
  });
});