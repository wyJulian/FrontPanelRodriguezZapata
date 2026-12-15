import { Component, input } from '@angular/core';

@Component({
  selector: 'app-lock-notice',
  templateUrl: './lock-notice.html',
  styleUrl: './lock-notice.css',
})
export class LockNotice {
  readonly reason = input('');
  readonly editable = input(true);
}
