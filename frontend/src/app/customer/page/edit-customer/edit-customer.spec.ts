import { Component, input, output } from '@angular/core';
import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { EditCustomer } from './edit-customer';
import { Customer, NewCustomer } from '../../model/customer.model';
import { CustomerService } from '../../service/customer-service';
import { BannerService } from 'src/app/shared/components/banner/banner.service';
import { CustomerDetails } from '../../components/customer-details/customer-details';
import { DataStore } from 'src/app/data-store/data-store';

// Lightweight stub to isolate EditCustomer from CustomerDetails' internal dependencies
@Component({
  selector: 'app-customer-details',
  template: '',
})
class MockCustomerDetails {
  customer = input<Customer>();
  save = output<Customer | NewCustomer>();
  back = output<void>();
}

describe('EditCustomer', () => {
  let component: EditCustomer;
  let fixture: ComponentFixture<EditCustomer>;
  let mockCustomerService: {
    createCustomer: ReturnType<typeof vi.fn>;
    updateCustomer: ReturnType<typeof vi.fn>;
  };
  let mockBannerService: { open: ReturnType<typeof vi.fn> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockActivatedRoute: Partial<ActivatedRoute>;
  let mockLocation: { back: ReturnType<typeof vi.fn> };
  let mockDataStore: Record<string, unknown>;

  const baseCustomerData = {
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

  const mockNewCustomer: NewCustomer = {
    ...baseCustomerData,
    password: 'SecretPassword123!',
  };

  const mockExistingCustomer: Customer = {
    id: 15,
    ...baseCustomerData,
  };

  beforeEach(async () => {
    mockCustomerService = {
      createCustomer: vi.fn(),
      updateCustomer: vi.fn(),
    };

    mockBannerService = {
      open: vi.fn(),
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    mockActivatedRoute = {};

    mockLocation = {
      back: vi.fn(),
    };

    mockDataStore = {};

    await TestBed.configureTestingModule({
      imports: [EditCustomer],
      providers: [
        { provide: CustomerService, useValue: mockCustomerService },
        { provide: BannerService, useValue: mockBannerService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: Location, useValue: mockLocation },
        { provide: DataStore, useValue: mockDataStore },
      ],
    })
      .overrideComponent(EditCustomer, {
        remove: { imports: [CustomerDetails] },
        add: { imports: [MockCustomerDetails] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(EditCustomer);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('saveCustomer', () => {
    it('should call createCustomer when payload does not have an id and navigate up on success', () => {
      mockCustomerService.createCustomer.mockReturnValue(of(mockExistingCustomer));

      component.saveCustomer(mockNewCustomer);

      expect(mockCustomerService.createCustomer).toHaveBeenCalledTimes(1);
      expect(mockCustomerService.createCustomer).toHaveBeenCalledWith(mockNewCustomer);
      expect(mockCustomerService.updateCustomer).not.toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['..'], {
        relativeTo: mockActivatedRoute,
      });
    });

    it('should call updateCustomer when payload has an id property and navigate up on success', () => {
      mockCustomerService.updateCustomer.mockReturnValue(of(mockExistingCustomer));

      component.saveCustomer(mockExistingCustomer);

      expect(mockCustomerService.updateCustomer).toHaveBeenCalledTimes(1);
      expect(mockCustomerService.updateCustomer).toHaveBeenCalledWith(mockExistingCustomer);
      expect(mockCustomerService.createCustomer).not.toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['..'], {
        relativeTo: mockActivatedRoute,
      });
    });

    it('should display missing information warning banner on 400 error', () => {
      mockCustomerService.createCustomer.mockReturnValue(
        throwError(() => ({ status: 400 }))
      );

      component.saveCustomer(mockNewCustomer);

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Missing information. Please enter all required fields and submit again.',
        {
          icon: 'warning_outline',
          warning: true,
          timeout: 10000,
        }
      );
    });

    it('should display unauthorized warning banner on 403 error', () => {
      mockCustomerService.createCustomer.mockReturnValue(
        throwError(() => ({ status: 403 }))
      );

      component.saveCustomer(mockNewCustomer);

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Not authorized to create a customer',
        {
          icon: 'warning_outline',
          warning: true,
          timeout: 10000,
        }
      );
    });

    it('should display server error banner when error status is greater than 500', () => {
      mockCustomerService.updateCustomer.mockReturnValue(
        throwError(() => ({ status: 503 }))
      );

      component.saveCustomer(mockExistingCustomer);

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Unable to create new customers at this time. Please try again later.',
        {
          icon: 'error_outline',
          error: true,
          timeout: 10000,
        }
      );
    });

    it('should display unknown error warning banner for other error statuses (including 500)', () => {
      mockCustomerService.updateCustomer.mockReturnValue(
        throwError(() => ({ status: 500 }))
      );

      component.saveCustomer(mockExistingCustomer);

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Unknown error occured',
        {
          icon: 'warning_outline',
          warning: true,
          timeout: 10000,
        }
      );
    });
  });

  describe('goBack', () => {
    it('should call location.back()', () => {
      component.goBack();

      expect(mockLocation.back).toHaveBeenCalledTimes(1);
    });
  });
});