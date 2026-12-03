import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CustomerProfile } from './customer-profile';
import { AuthenticationService } from 'src/app/authentication/service/authentication-service';
import { DataStore } from 'src/app/data-store/data-store';
import { CustomerService } from '../../service/customer-service';
import { Customer } from '../../model/customer.model';

describe('CustomerProfile', () => {
  let component: CustomerProfile;
  let fixture: ComponentFixture<CustomerProfile>;
  let mockCustomerService: { getCustomer: ReturnType<typeof vi.fn> };
  let mockDataStore: {
    customerId: ReturnType<typeof signal<number | undefined>>;
  };
  let mockAuthService: Record<string, unknown>;
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockActivatedRoute: Partial<ActivatedRoute>;

  const mockCustomer: Customer = {
    id: 12,
    firstName: 'Alice',
    lastName: 'Johnson',
    street: '123 Maple St',
    street2: 'Apt 4B',
    city: 'Omaha',
    state: 'NE',
    zipCode: '68102',
    email: 'alice.johnson@example.com',
    phoneNumber: '402-555-0199',
    dogs: [],
  };

  beforeEach(async () => {
    mockCustomerService = {
      getCustomer: vi.fn().mockReturnValue(of(mockCustomer)),
    };

    mockDataStore = {
      customerId: signal(12),
    };

    mockAuthService = {};

    mockRouter = {
      navigate: vi.fn(),
    };

    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [CustomerProfile],
      providers: [
        { provide: CustomerService, useValue: mockCustomerService },
        { provide: DataStore, useValue: mockDataStore },
        { provide: AuthenticationService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerProfile);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize customer signal as undefined before ngOnInit', () => {
    expect(component.customer()).toBeUndefined();
  });

  describe('ngOnInit', () => {
    it('should fetch customer using dataStore.customerId() and update the customer signal', () => {
      fixture.detectChanges();

      expect(mockCustomerService.getCustomer).toHaveBeenCalledTimes(1);
      expect(mockCustomerService.getCustomer).toHaveBeenCalledWith(12);
      expect(component.customer()).toEqual(mockCustomer);
    });

    it('should return early and not call getCustomer when dataStore.customerId() is undefined', () => {
      mockDataStore.customerId.set(undefined);

      fixture.detectChanges();

      expect(mockCustomerService.getCustomer).not.toHaveBeenCalled();
      expect(component.customer()).toBeUndefined();
    });

    it('should keep customer signal undefined when getCustomer fails', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const error = new Error('Failed to fetch customer');
      mockCustomerService.getCustomer.mockReturnValue(throwError(() => error));

      fixture.detectChanges();

      expect(mockCustomerService.getCustomer).toHaveBeenCalledWith(12);
      expect(component.customer()).toBeUndefined();
      expect(consoleSpy).toHaveBeenCalledWith(error);

      consoleSpy.mockRestore();
    });
  });

  describe('edit', () => {
    it('should navigate to relative "edit" route using activeRoute', () => {
      component.edit();

      expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['edit'], {
        relativeTo: mockActivatedRoute,
      });
    });
  });
});