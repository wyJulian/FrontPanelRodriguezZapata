import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { installInputRules } from './core/input-rules';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    installInputRules();
  }
}
