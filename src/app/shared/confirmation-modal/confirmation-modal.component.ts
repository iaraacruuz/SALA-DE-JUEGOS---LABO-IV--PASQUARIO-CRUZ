import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirmation-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="confirmation-banner" *ngIf="isVisible" [@slideDown]>
      <div class="banner-content">
        <div class="banner-icon">⚠️</div>
        <div class="banner-text">
          <h4>{{ title }}</h4>
          <p>{{ message }}</p>
        </div>
        <div class="banner-actions">
          <button class="btn-cancel" (click)="onCancel()">{{ cancelText }}</button>
          <button class="btn-confirm" (click)="onConfirm()">{{ confirmText }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .confirmation-banner {
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9999;
      width: 90%;
      max-width: 600px;
      animation: slideDown 0.3s ease-out;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }

    .banner-content {
      background: white;
      border-radius: 15px;
      padding: 20px 25px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      gap: 20px;
      border-left: 5px solid #58cc71;
    }

    .banner-icon {
      font-size: 2em;
      flex-shrink: 0;
    }

    .banner-text {
      flex: 1;
    }

    .banner-text h4 {
      margin: 0 0 5px 0;
      font-size: 1.1em;
      font-weight: 700;
      color: #2d5016;
    }

    .banner-text p {
      margin: 0;
      font-size: 0.95em;
      color: #666;
      line-height: 1.4;
    }

    .banner-actions {
      display: flex;
      gap: 10px;
      flex-shrink: 0;
    }

    .btn-cancel,
    .btn-confirm {
      padding: 10px 20px;
      border: none;
      border-radius: 8px;
      font-size: 0.95em;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .btn-cancel {
      background: #f0f0f0;
      color: #666;
    }

    .btn-cancel:hover {
      background: #e0e0e0;
    }

    .btn-confirm {
      background: linear-gradient(135deg, #58cc71, #45a85a);
      color: white;
      box-shadow: 0 2px 8px rgba(88, 204, 113, 0.3);
    }

    .btn-confirm:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(88, 204, 113, 0.4);
    }

    @media (max-width: 600px) {
      .confirmation-banner {
        width: 95%;
        top: 10px;
      }

      .banner-content {
        flex-direction: column;
        gap: 15px;
        padding: 18px 20px;
      }

      .banner-icon {
        font-size: 1.5em;
      }

      .banner-text {
        text-align: center;
      }

      .banner-actions {
        width: 100%;
        justify-content: center;
      }

      .btn-cancel,
      .btn-confirm {
        flex: 1;
      }
    }
  `]
})
export class ConfirmationModalComponent {
  @Input() isVisible: boolean = false;
  @Input() title: string = 'Confirmar';
  @Input() message: string = '¿Estás seguro?';
  @Input() confirmText: string = 'Sí';
  @Input() cancelText: string = 'No';
  
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  onConfirm() {
    this.confirm.emit();
  }

  onCancel() {
    this.cancel.emit();
  }
}
