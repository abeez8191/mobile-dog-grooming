import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { CustomerService } from '../../service/customer-service';
import { Customer } from 'src/app/customer/model/customer.model'
import { BannerService } from 'src/app/shared/components/banner/banner.service';

@Component({
  selector: 'app-list-customers',
  imports: [],
  templateUrl: './list-customers.html',
  styleUrl: './list-customers.scss',
})
export class ListCustomers implements OnInit{
  customerService = inject(CustomerService);
  customerList: WritableSignal<Customer[]> = signal([]);

  bannerService = inject(BannerService);

  ngOnInit(): void {
    this.customerService.getCustomers().subscribe({
      next: (customers) => {
        this.customerList.set(customers);
      },
      error: (error) => {
        this.bannerService.open('Unable to fetch customers at this moment. Please try again later.',
          {
            icon: 'warning_outline',
            warning: true,
            timeout: 10000
        });
      }
    });
  }
}
