import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  private sidebarOpen = false;
  private sidebarStateSubject = new Subject<boolean>();
  public sidebarState$ = this.sidebarStateSubject.asObservable();

  private searchSubject = new Subject<string>();
  public search$ = this.searchSubject.asObservable();

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
    this.sidebarStateSubject.next(this.sidebarOpen);
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
    this.sidebarStateSubject.next(false);
  }

  emitSearch(term: string): void {
    this.searchSubject.next(term);
  }
}
