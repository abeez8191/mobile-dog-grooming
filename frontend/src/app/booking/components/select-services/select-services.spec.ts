import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { SelectServices } from './select-services';
import { ServicesService } from 'src/app/grooming-service/service/services-service';
import { Service } from 'src/app/grooming-service/model/services.model';
import { BannerService } from 'src/app/shared/components/banner/banner.service';

describe('SelectServices', () => {
  let component: SelectServices;
  let fixture: ComponentFixture<SelectServices>;
  let mockServicesService: { getServices: ReturnType<typeof vi.fn> };
  let mockBannerService: { open: ReturnType<typeof vi.fn> };

  const mockServices: Service[] = [
    { id: 1, name: 'Full Groom', price: 75, duration: 90 },
    { id: 2, name: 'Bath & Brush', price: 45, duration: 45 },
    { id: 3, name: 'Nail Trim', price: 15, duration: 15 },
  ];

  beforeEach(async () => {
    mockServicesService = {
      getServices: vi.fn().mockReturnValue(of(mockServices)),
    };

    mockBannerService = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [SelectServices],
      providers: [
        { provide: ServicesService, useValue: mockServicesService },
        { provide: BannerService, useValue: mockBannerService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectServices);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize signals to default state before ngOnInit', () => {
    expect(component.isLoading()).toBe(true);
    expect(component.services()).toEqual([]);
    expect(component.selectedServices()).toEqual([]);
  });

  describe('ngOnInit', () => {
    it('should load services and set isLoading to false', () => {
      fixture.detectChanges();

      expect(mockServicesService.getServices).toHaveBeenCalledTimes(1);
      expect(component.isLoading()).toBe(false);
      expect(component.services()).toEqual(mockServices);
    });

    it('should leave services empty if getServices fails', () => {
      mockServicesService.getServices.mockReturnValue(
        throwError(() => new Error('Failed to load services'))
      );

      expect(() => fixture.detectChanges()).not.toThrow();
      expect(component.services()).toEqual([]);
    });
  });

  describe('addService and removeService', () => {
    it('should append a service to selectedServices when addService is called', () => {
      component.addService(mockServices[0]);
      component.addService(mockServices[1]);

      expect(component.selectedServices()).toEqual([
        mockServices[0],
        mockServices[1],
      ]);
    });

    it('should remove only one matching instance when removeService is called', () => {
      // Add the same service twice
      component.addService(mockServices[0]);
      component.addService(mockServices[0]);
      component.addService(mockServices[1]);

      component.removeService(mockServices[0]);

      expect(component.selectedServices()).toEqual([
        mockServices[0],
        mockServices[1],
      ]);
    });

    it('should do nothing when removeService is called for a service not in selectedServices', () => {
      component.addService(mockServices[0]);

      component.removeService(mockServices[2]);

      expect(component.selectedServices()).toEqual([mockServices[0]]);
    });
  });

  describe('navigation outputs', () => {
    it('should emit selectedServices on select output when next() is called with selections', () => {
      const selectSpy = vi.fn();
      component.select.subscribe(selectSpy);

      component.addService(mockServices[0]);
      component.next();

      expect(selectSpy).toHaveBeenCalledTimes(1);
      expect(selectSpy).toHaveBeenCalledWith([mockServices[0]]);
      expect(mockBannerService.open).not.toHaveBeenCalled();
    });

    it('should open a warning banner and not emit select when next() is called with no selections', () => {
      const selectSpy = vi.fn();
      component.select.subscribe(selectSpy);

      component.next();

      expect(selectSpy).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Please select a service before continuing.',
        {
          icon: 'warning_outlined',
          warning: true,
          timeout: 10000,
        }
      );
    });

    it('should emit on back output when previous() is called', () => {
      const backSpy = vi.fn();
      component.back.subscribe(backSpy);

      component.previous();

      expect(backSpy).toHaveBeenCalledTimes(1);
    });
  });
});