import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CoursesService } from '../../../services/courses.service';
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment';
import { Course } from '../../../models/course.model';

@Component({
  selector: 'app-course-player',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="player-page">

      <!-- Topbar -->
      <div class="player-topbar">
        <a [routerLink]="['/courses', courseSlug]" class="back-link">
          ← Back to course
        </a>
        <div class="course-title">{{ course?.title }}</div>
        <div class="progress-info" *ngIf="lessons.length > 0">
          {{ completedCount }}/{{ lessons.length }} lessons
        </div>
      </div>

      <div class="player-layout">

        <!-- Video area -->
        <div class="video-area">
          <div class="loading-state" *ngIf="loadingLessons">
            Loading lessons...
          </div>

          <!-- No lessons yet -->
          <div class="no-lessons" *ngIf="!loadingLessons && lessons.length === 0">
            <div class="no-icon">📹</div>
            <h2>No lessons yet</h2>
            <p>The instructor is still uploading content. Check back soon.</p>
          </div>

          <!-- Video player -->
          <div class="video-container" *ngIf="currentLesson?.video_url">
            <video
              #videoPlayer
              class="video-player"
              [src]="currentLesson.video_url"
              controls
              controlsList="nodownload"
              (ended)="onVideoEnded()"
              (timeupdate)="onTimeUpdate($event)"
            >
              Your browser does not support the video tag.
            </video>
          </div>

          <!-- Lesson info -->
          <!-- Lesson info: one compact row -->
        <div class="lesson-info" *ngIf="currentLesson">
          <h1>{{ currentLesson.title }}</h1>

          <div class="lesson-controls">
            <button class="nav-btn" [disabled]="currentIndex === 0" (click)="prevLesson()">
              ← Previous
            </button>
            <span class="lesson-counter">{{ currentIndex + 1 }} / {{ lessons.length }}</span>
            <button class="nav-btn" [disabled]="currentIndex === lessons.length - 1" (click)="nextLesson()">
              Next →
            </button>
            <button
              class="complete-btn"
              [class.completed]="isCompleted(currentLesson.id)"
              (click)="markComplete(currentLesson.id)"
            >
              {{ isCompleted(currentLesson.id) ? '✅ Completed' : 'Mark as complete' }}
            </button>
          </div>
        </div>
        </div>

        <!-- Sidebar — lesson list -->
        <div class="lessons-sidebar">
          <div class="sidebar-header">
            <h2>Course Content</h2>
            <span class="lesson-count">{{ lessons.length }} lessons</span>
          </div>

          <div class="lesson-item"
            *ngFor="let l of lessons; let i = index"
            [class.active]="currentIndex === i"
            [class.done]="isCompleted(l.id)"
            (click)="selectLesson(i)"
          >
            <div class="lesson-icon">
              <span *ngIf="isCompleted(l.id)">✅</span>
              <span *ngIf="!isCompleted(l.id) && currentIndex === i">▶</span>
              <span *ngIf="!isCompleted(l.id) && currentIndex !== i">{{ i + 1 }}</span>
            </div>
            <div class="lesson-meta">
              <span class="lesson-name">{{ l.title }}</span>
              <span class="lesson-duration" *ngIf="l.video_duration">
                {{ formatDuration(l.video_duration) }}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .player-page { background: #0f172a; min-height: 100vh; color: #e2e8f0; }

    .player-topbar {
      display: flex; align-items: center; gap: 16px;
      padding: 12px 24px; background: #1e293b;
      border-bottom: 1px solid rgba(99,102,241,0.2);
      position: sticky; top: 0; z-index: 50;
    }
    .back-link {
      color: #94a3b8; text-decoration: none; font-size: 14px;
      white-space: nowrap;
    }
    .back-link:hover { color: #e2e8f0; }
    .course-title {
      flex: 1; font-size: 15px; font-weight: 600;
      color: #e2e8f0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .progress-info { font-size: 13px; color: #64748b; white-space: nowrap; }

   .player-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  align-items: start;           /* no fixed height */
}

    /* Video area */
   .video-area { overflow: visible; }
    .loading-state, .no-lessons {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; height: 300px; color: #64748b; text-align: center;
    }
    .no-icon { font-size: 48px; margin-bottom: 16px; }
    .no-lessons h2 { font-size: 20px; font-weight: 700; color: #e2e8f0; margin: 0 0 8px; }
    .no-lessons p  { font-size: 14px; margin: 0; }

   .video-container {
  background: #000;
  width: 100%;
  aspect-ratio: 16/9;
  max-height: 78vh;
}
   .video-player { width: 100%; height: 100%; display: block; object-fit: contain; }

   .player-topbar { top: 64px; }   /* sit below the main navbar */

          .lesson-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 10px 20px;
        border-bottom: 1px solid #1e293b;
        flex-wrap: wrap;
      }
    .lesson-header {
      display: flex; justify-content: space-between;
      align-items: flex-start; margin-bottom: 20px; gap: 16px;
    }
        .lesson-info h1 {
      font-size: 17px;
      font-weight: 700;
      color: #f1f5f9;
      margin: 0;
      flex: 1;
      min-width: 160px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
      .lesson-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lesson-counter { font-size: 13px; color: #64748b; white-space: nowrap; }
.nav-btn, .complete-btn { padding: 6px 12px; font-size: 13px; }
    .complete-btn {
      padding: 8px 16px; border-radius: 8px; font-size: 13px;
      font-weight: 700; border: 1.5px solid #4f46e5; color: #818cf8;
      background: transparent; cursor: pointer; white-space: nowrap;
      transition: all 0.2s; flex-shrink: 0;
    }
    .complete-btn.completed {
      background: #4f46e5; color: #fff; border-color: #4f46e5;
    }
    .complete-btn:hover { background: #4f46e5; color: #fff; }

    .lesson-nav {
      display: flex; align-items: center; gap: 16px;
    }
    .nav-btn {
      padding: 8px 16px; border-radius: 8px; font-size: 14px;
      font-weight: 600; border: 1px solid #334155; color: #94a3b8;
      background: #1e293b; cursor: pointer; transition: all 0.2s;
    }
    .nav-btn:hover:not(:disabled) { border-color: #4f46e5; color: #818cf8; }
    .nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .lesson-nav span { font-size: 14px; color: #64748b; }

    /* Sidebar */
    .lessons-sidebar {
  position: sticky;
  top: 121px;                   /* navbar 64px + topbar 57px */
  max-height: calc(100vh - 121px);
  overflow-y: auto;
}
    .sidebar-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 20px; border-bottom: 1px solid #1e293b;
      position: sticky; top: 0; background: #0f172a; z-index: 10;
    }
    .sidebar-header h2 { font-size: 14px; font-weight: 700; color: #e2e8f0; margin: 0; }
    .lesson-count { font-size: 12px; color: #64748b; }

    .lesson-item {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 20px; cursor: pointer;
      border-bottom: 1px solid rgba(255,255,255,0.04);
      transition: background 0.15s;
    }
    .lesson-item:hover  { background: #1e293b; }
    .lesson-item.active { background: rgba(79,70,229,0.15); }
    .lesson-item.done   { opacity: 0.7; }

    .lesson-icon {
      width: 28px; height: 28px; border-radius: 50%;
      background: #1e293b; color: #94a3b8;
      display: flex; align-items: center; justify-content: center;
      font-size: 12px; font-weight: 700; flex-shrink: 0;
    }
    .lesson-item.active .lesson-icon { background: #4f46e5; color: #fff; }

    .lesson-meta { flex: 1; overflow: hidden; }
    .lesson-name {
      display: block; font-size: 13px; font-weight: 500;
      color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .lesson-item.active .lesson-name { color: #e2e8f0; font-weight: 600; }
    .lesson-duration { font-size: 12px; color: #475569; }

    @media (max-width: 768px) {
      .player-layout { grid-template-columns: 1fr; }
      .lessons-sidebar { border-left: none; border-top: 1px solid #1e293b; }
    }
  `]
})
export class CoursePlayerComponent implements OnInit {
  course:       Course | null = null;
  courseSlug    = '';
  lessons:      any[]         = [];
  currentIndex  = 0;
  completedIds: string[]      = [];
  loadingLessons = true;

  get currentLesson(): any {
    return this.lessons[this.currentIndex] || null;
  }

  get completedCount(): number {
    return this.completedIds.length;
  }

  constructor(
    private route:          ActivatedRoute,
    private coursesService: CoursesService,
    private authService:    AuthService,
    private http:           HttpClient,
  ) {}

  ngOnInit(): void {
    this.courseSlug = this.route.snapshot.paramMap.get('slug') || '';
    this.coursesService.get(this.courseSlug).subscribe({
      next: data => {
        this.course = data;
        this.loadLessons(data.id);
      },
      error: () => { this.loadingLessons = false; }
    });
  }

  loadLessons(courseId: string): void {
    this.http.get<any[]>(`${environment.apiUrl}/education/${courseId}/lessons`)
      .subscribe({
        next: data => {
          this.lessons       = data;
          this.loadingLessons = false;
        },
        error: () => { this.loadingLessons = false; }
      });
  }

  selectLesson(index: number): void {
    this.currentIndex = index;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  prevLesson(): void {
    if (this.currentIndex > 0) this.currentIndex--;
  }

  nextLesson(): void {
    if (this.currentIndex < this.lessons.length - 1) this.currentIndex++;
  }

  isCompleted(lessonId: string): boolean {
    return this.completedIds.includes(lessonId);
  }

  markComplete(lessonId: string): void {
  if (!this.isCompleted(lessonId)) {
    this.completedIds.push(lessonId);
    this.coursesService.updateProgress(lessonId, true)
      .subscribe({ error: () => {} });
  }
  if (this.currentIndex < this.lessons.length - 1) {
    setTimeout(() => this.nextLesson(), 800);
  }
}

  onVideoEnded(): void {
  if (this.currentLesson) {
    this.markComplete(this.currentLesson.id);
  }
}

  onTimeUpdate(event: Event): void {
    // Could track watch time here
  }

  formatDuration(secs: number): string {
    if (!secs) return '';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}