import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ListCustomers } from './list-customers';
import { CustomerService } from '../../service/customer-service';
import { Customer } from 'src/app/customer/model/customer.model';
import { BannerService } from 'src/app/shared/components/banner/banner.service';

describe('ListCustomers', () => {
  let component: ListCustomers;
  let fixture: ComponentFixture<ListCustomers>;
  let mockCustomerService: { getCustomers: ReturnType<typeof vi.fn> };
  let mockBannerService: { open: ReturnType<typeof vi.fn> };

  const mockCustomers: Customer[] = [
    {
      id: 1,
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
    },
    {
      id: 2,
      firstName: 'Bob',
      lastName: 'Smith',
      street: '456 Oak Ave',
      street2: '',
      city: 'Lincoln',
      state: 'NE',
      zipCode: '68508',
      email: 'bob.smith@example.com',
      phoneNumber: '402-555-0142',
      dogs: [],
    },
  ];

  beforeEach(async () => {
    mockCustomerService = {
      getCustomers: vi.fn().mockReturnValue(of(mockCustomers)),
    };

    mockBannerService = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ListCustomers],
      providers: [
        { provide: CustomerService, useValue: mockCustomerService },
        { provide: BannerService, useValue: mockBannerService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ListCustomers);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize customerList signal as an empty array before ngOnInit', () => {
    expect(component.customerList()).toEqual([]);
  });

  describe('ngOnInit', () => {
    it('should fetch customers and update the customerList signal', () => {
      fixture.detectChanges();

      expect(mockCustomerService.getCustomers).toHaveBeenCalledTimes(1);
      expect(component.customerList()).toEqual(mockCustomers);
      expect(component.customerList()[0].firstName).toBe('Alice');
      expect(component.customerList()[1].lastName).toBe('Smith');
      expect(mockBannerService.open).not.toHaveBeenCalled();
    });

    it('should keep customerList empty if getCustomers returns an empty array', () => {
      mockCustomerService.getCustomers.mockReturnValue(of([]));

      fixture.detectChanges();

      expect(mockCustomerService.getCustomers).toHaveBeenCalledTimes(1);
      expect(component.customerList()).toEqual([]);
      expect(mockBannerService.open).not.toHaveBeenCalled();
    });

    it('should keep customerList empty and open a warning banner when getCustomers fails', () => {
      mockCustomerService.getCustomers.mockReturnValue(
        throwError(() => new Error('Network error'))
      );

      fixture.detectChanges();

      expect(mockCustomerService.getCustomers).toHaveBeenCalledTimes(1);
      expect(component.customerList()).toEqual([]);
      expect(mockBannerService.open).toHaveBeenCalledTimes(1);
      expect(mockBannerService.open).toHaveBeenCalledWith(
        'Unable to fetch customers at this moment. Please try again later.',
        {
          icon: 'warning_outline',
          warning: true,
          timeout: 10000,
        }
      );
    });
  });
});