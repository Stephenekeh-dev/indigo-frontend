import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../services/admin.service';
import { ServiceListing } from '../../../models/service.model';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiService } from '../../../services/api.service';
@Component({
  selector: 'app-admin-services',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-page">
      <div class="page-head">
        <div>
          <h1>Services</h1>
          <p>Manage consulting service listings</p>
        </div>
        <button class="btn btn-primary" (click)="openCreateForm()">
          + Add Service
        </button>
      </div>

      <!-- Create / Edit form -->
      <div class="form-card" *ngIf="showForm">
        <h2>{{ editingId ? 'Edit Service' : 'New Service' }}</h2>
        <div class="form-grid">
          <div class="field">
            <label>Title *</label>
            <input
              type="text"
              [(ngModel)]="form.title"
              placeholder="e.g. Rust Migration Consulting"
            />
          </div>
          <div class="field">
            <label>Service Type *</label>
            <select [(ngModel)]="form.service_type">
              <option value="migration">Migration</option>
              <option value="custom_app">Custom App</option>
              <option value="code_review">Code Review</option>
              <option value="general_consulting">General Consulting</option>
              <option value="retainer">Retainer</option>
              <option value="blockchain_consulting">Blockchain Consulting</option>
            </select>
          </div>
          <div class="field">
            <label>Price (USD/hr) *</label>
            <input type="number" [(ngModel)]="form.price_usd" placeholder="150" />
          </div>
          <div class="field">
            <label>Duration (hours)</label>
            <input type="number" [(ngModel)]="form.duration_hours" placeholder="1" />
          </div>
          <div class="field full">
            <label>Short Description</label>
            <input
              type="text"
              [(ngModel)]="form.short_desc"
              placeholder="One line summary"
            />
          </div>
          <div class="field full">
            <label>Full Description *</label>
            <textarea
              [(ngModel)]="form.description"
              rows="4"
              placeholder="Detailed description..."
            ></textarea>
          </div>
          <div class="field">
            <label>Active?</label>
            <select [(ngModel)]="form.is_active">
              <option [ngValue]="true">Yes — visible to clients</option>
              <option [ngValue]="false">No — hidden</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-ghost" (click)="cancelForm()">Cancel</button>
          <div class="success-msg" *ngIf="formSuccess">
            ✅ Service {{ editingId ? 'updated' : 'created' }} successfully!
          </div>
          <div class="error-msg" *ngIf="formError">{{ formError }}</div>
          <button
            class="btn btn-primary"
            (click)="submitForm()"
            [disabled]="saving"
          >
            {{ saving ? 'Saving...' : (editingId ? 'Update Service' : 'Create Service') }}
          </button>
        </div>
      </div>

      <!-- Delete confirmation modal -->
      <div class="modal-overlay" *ngIf="deletingId">
        <div class="modal">
          <h3>Delete Service?</h3>
          <p>
            Are you sure you want to delete
            <strong>{{ getServiceTitle(deletingId) }}</strong>?
            This cannot be undone.
          </p>
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="deletingId = null">Cancel</button>
            <button
              class="btn btn-danger"
              (click)="confirmDelete()"
              [disabled]="deleting"
            >
              {{ deleting ? 'Deleting...' : 'Yes, Delete' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Services table -->
      <div class="data-card">
        <div class="loading" *ngIf="loading">Loading services...</div>
        <table class="data-table" *ngIf="!loading">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Price</th>
              <th>Duration</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of services">
              <td>
                <strong>{{ s.title }}</strong>
                <small>{{ s.short_desc }}</small>
              </td>
              <td>
                <span class="type-badge">
                  {{ s.service_type.replace('_',' ') }}
                </span>
              </td>
              <td class="price">{{ formatPrice(s.price_usd) }}/hr</td>
              <td>{{ s.duration_hours ? s.duration_hours + 'h' : '—' }}</td>
              <td>
                <span class="status-dot active"   *ngIf="s.is_active">Active</span>
                <span class="status-dot inactive" *ngIf="!s.is_active">Inactive</span>
              </td>
              <td>
                <div class="action-btns">
                  <button class="btn-icon edit"   (click)="openEditForm(s)">✏️ Edit</button>
                  <button class="btn-icon delete" (click)="promptDelete(s.id)">🗑 Delete</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="services.length === 0">
              <td colspan="6" class="empty-row">No services found</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .admin-page {}
    .page-head {
      display: flex; justify-content: space-between; align-items: flex-start;
      margin-bottom: 24px;
    }
    .page-head h1 { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
    .page-head p  { font-size: 14px; color: #64748b; margin: 0; }

    /* Form */
    .form-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px;
      padding: 24px; margin-bottom: 24px;
    }
    .form-card h2 { font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 20px; }
    .form-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px;
    }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field.full { grid-column: 1 / -1; }
    label {
      font-size: 12px; font-weight: 600; color: #64748b;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    input, select, textarea {
      padding: 10px 12px; border: 1.5px solid #e2e8f0; border-radius: 8px;
      font-size: 14px; color: #0f172a; background: #fff; outline: none;
      transition: border-color 0.2s; font-family: inherit;
    }
    input:focus, select:focus, textarea:focus { border-color: #4f46e5; }
    textarea { resize: vertical; }
    .form-actions {
      display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
    }
    .success-msg { font-size: 14px; color: #15803d; font-weight: 500; }
    .error-msg   { font-size: 14px; color: #b91c1c; }

    /* Modal */
    .modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
    }
    .modal {
      background: #fff; border-radius: 16px; padding: 32px;
      max-width: 420px; width: 90%; box-shadow: 0 20px 60px rgba(0,0,0,0.2);
    }
    .modal h3 { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 10px; }
    .modal p  { font-size: 14px; color: #64748b; margin: 0 0 24px; line-height: 1.6; }
    .modal-actions { display: flex; gap: 10px; justify-content: flex-end; }

    /* Table */
    .data-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px;
      overflow: hidden;
    }
    .loading { padding: 48px; text-align: center; color: #64748b; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th {
      background: #f8fafc; padding: 12px 16px; text-align: left;
      font-size: 12px; font-weight: 700; color: #64748b;
      text-transform: uppercase; letter-spacing: 0.5px;
      border-bottom: 1px solid #e2e8f0;
    }
    .data-table td {
      padding: 14px 16px; border-bottom: 1px solid #f1f5f9;
      font-size: 14px; color: #475569; vertical-align: middle;
    }
    .data-table tr:last-child td { border-bottom: none; }
    .data-table td strong { display: block; font-weight: 600; color: #0f172a; }
    .data-table td small  { font-size: 12px; color: #94a3b8; }
    .price { font-weight: 700; color: #4f46e5 !important; }
    .empty-row {
      text-align: center; color: #94a3b8; padding: 32px !important;
    }
    .type-badge {
      padding: 3px 10px; border-radius: 20px; font-size: 12px;
      font-weight: 600; background: #ede9fe; color: #4f46e5;
      text-transform: capitalize; white-space: nowrap;
    }
    .status-dot {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 12px; font-weight: 600;
    }
    .status-dot::before {
      content: ''; width: 7px; height: 7px; border-radius: 50%;
    }
    .status-dot.active::before   { background: #10b981; }
    .status-dot.inactive::before { background: #ef4444; }
    .status-dot.active   { color: #15803d; }
    .status-dot.inactive { color: #b91c1c; }

    /* Action buttons */
    .action-btns { display: flex; gap: 6px; }
    .btn-icon {
      padding: 5px 10px; border-radius: 6px; font-size: 12px;
      font-weight: 600; border: none; cursor: pointer; transition: all 0.2s;
    }
    .btn-icon.edit   { background: #ede9fe; color: #4f46e5; }
    .btn-icon.edit:hover   { background: #ddd6fe; }
    .btn-icon.delete { background: #fee2e2; color: #b91c1c; }
    .btn-icon.delete:hover { background: #fecaca; }

    /* Buttons */
    .btn {
      padding: 10px 20px; border-radius: 8px; font-size: 14px;
      font-weight: 700; border: none; cursor: pointer; transition: all 0.2s;
    }
    .btn-primary { background: #4f46e5; color: #fff; }
    .btn-primary:hover:not(:disabled) { background: #4338ca; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-ghost  { background: #f1f5f9; color: #475569; }
    .btn-ghost:hover { background: #e2e8f0; }
    .btn-danger { background: #ef4444; color: #fff; }
    .btn-danger:hover:not(:disabled) { background: #dc2626; }
    .btn-danger:disabled { opacity: 0.6; cursor: not-allowed; }
  `]
})
export class AdminServicesComponent implements OnInit {
  services:    ServiceListing[] = [];
  loading      = true;
  showForm     = false;
  editingId:   string | null = null;
  deletingId:  string | null = null;
  saving       = false;
  deleting     = false;
  formSuccess  = false;
  formError    = '';

  form = {
    title:          '',
    description:    '',
    short_desc:     '',
    service_type:   'general_consulting',
    price_usd:      100,
    duration_hours: 1,
    is_active:      true,
  };

  constructor(private adminService: AdminService, private api:  ApiService, private http: HttpClient,) {}

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.adminService.listServices().subscribe({
      next: data => { this.services = data; this.loading = false; },
      error: ()   => { this.loading = false; }
    });
  }

  openCreateForm(): void {
    this.editingId = null;
    this.form = {
      title: '', description: '', short_desc: '',
      service_type: 'general_consulting', price_usd: 100,
      duration_hours: 1, is_active: true,
    };
    this.formSuccess = false;
    this.formError   = '';
    this.showForm    = true;
  }

  openEditForm(s: ServiceListing): void {
    this.editingId = s.id;
    this.form = {
      title:          s.title,
      description:    s.description,
      short_desc:     s.short_desc || '',
      service_type:   s.service_type,
      price_usd:      s.price_usd,
      duration_hours: s.duration_hours || 1,
      is_active:      s.is_active,
    };
    this.formSuccess = false;
    this.formError   = '';
    this.showForm    = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelForm(): void {
    this.showForm    = false;
    this.editingId   = null;
    this.formError   = '';
    this.formSuccess = false;
  }

  submitForm(): void {
    if (!this.form.title || !this.form.description) return;
    this.saving     = true;
    this.formError  = '';
    this.formSuccess = false;

    if (this.editingId) {
      this.adminService.updateService(this.editingId, this.form).subscribe({
        next: updated => {
          const idx = this.services.findIndex(s => s.id === this.editingId);
          if (idx !== -1) this.services[idx] = updated;
          this.saving      = false;
          this.formSuccess = true;
          this.showForm    = false;
          this.editingId   = null;
          setTimeout(() => this.formSuccess = false, 3000);
        },
        error: e => {
          this.formError = e?.error?.error?.message || 'Update failed';
          this.saving    = false;
        }
      });
    } else {
      this.adminService.createService(this.form).subscribe({
        next: created => {
          this.services.unshift(created);
          this.saving      = false;
          this.formSuccess = true;
          this.showForm    = false;
          setTimeout(() => this.formSuccess = false, 3000);
        },
        error: e => {
          this.formError = e?.error?.error?.message || 'Create failed';
          this.saving    = false;
        }
      });
    }
  }

  promptDelete(id: string): void {
    this.deletingId = id;
  }

  confirmDelete(): void {
    if (!this.deletingId) return;
    this.deleting = true;

    this.adminService.deleteService(this.deletingId).subscribe({
      next: () => {
        this.services  = this.services.filter(s => s.id !== this.deletingId);
        this.deletingId = null;
        this.deleting   = false;
      },
      error: e => {
        console.error('Delete failed', e);
        this.deleting   = false;
        this.deletingId = null;
      }
    });
  }

  getServiceTitle(id: string | null): string {
    if (!id) return '';
    return this.services.find(s => s.id === id)?.title || '';
  }

  formatPrice(price: number): string {
     return '$' + price;
     }
  
  // Lessons
getLessons(courseId: string): Observable<any[]> {
  return this.api.get<any[]>(`education/${courseId}/lessons`);
}

uploadLesson(courseId: string, formData: FormData): Observable<any> {
  return this.http.post<any>(
    `${environment.apiUrl}/education/${courseId}/lessons`,
    formData
  );
}
}