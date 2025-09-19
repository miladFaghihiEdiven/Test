import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PostListComponent } from './features/post-list/post-list.component';
import { provideHttpClient } from '@angular/common/http';
import { SignoPadComponent } from './signotec/demo/signopad.component';
import { PdfDemoComponent } from './signotec/pdf-demo';
import { PdfDemo3Component } from './signotec/pdf-demo-3/pdf-demo.component';

@Component({
  selector: 'app-root',
  imports: [PostListComponent, SignoPadComponent, PdfDemoComponent, PdfDemo3Component],
  template: `
    <!-- <post-list/> -->
    <!-- <app-signopad/>
    <app-pdf-demo/> -->
    <!-- <app-secure-pdf-signing/> -->
    <app-pdf-demo-3/>
`,
})
export class App {
  name = 'Angular';
}

bootstrapApplication(App, {
  providers: [provideHttpClient()],
});
