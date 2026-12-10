import { Component } from '@angular/core';
import { BillingHistoryComponent } from '../../../shared/pages/billing-history/billing-history.component';

@Component({
  selector: 'app-sales-history',
  standalone: true,
  imports: [BillingHistoryComponent],
  template: `<app-billing-history></app-billing-history>`
})
export class SalesHistoryComponent {}
