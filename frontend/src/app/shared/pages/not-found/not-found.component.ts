import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="not-found-container">
      <div class="not-found-content">
        <h1>404</h1>
        <h2>Page Not Found</h2>
        <p>Sorry, the page you're looking for doesn't exist.</p>
        <a routerLink="/login" class="btn-home">Return to Login</a>
      </div>
    </div>
  `,
  styles: [`
    .not-found-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #082B63 0%, #062653 100%);
    }

    .not-found-content {
      text-align: center;
      color: white;

      h1 {
        font-size: 120px;
        margin: 0;
        font-weight: 700;
      }

      h2 {
        font-size: 32px;
        margin: 10px 0 20px 0;
      }

      p {
        font-size: 16px;
        margin-bottom: 30px;
        color: rgba(255, 255, 255, 0.8);
      }

      .btn-home {
        display: inline-block;
        padding: 12px 30px;
        background: #0866D9;
        color: white;
        text-decoration: none;
        border-radius: 8px;
        transition: all 0.3s ease;

        &:hover {
          background: #0652a3;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(8, 102, 217, 0.3);
        }
      }
    }
  `]
})
export class NotFoundComponent {}
