import { Component } from '@angular/core';
import { PdfSigningComponent } from './pdf-signing.component';

/**
 * Demo component showing how to use the PDF signing component
 */
@Component({
  selector: 'app-pdf-demo',
  standalone: true,
  imports: [PdfSigningComponent],
  template: `
    <div class="demo-container">
      <h1>PDF Digital Signing Demo</h1>
      <p>This demo shows how to integrate signotec devices for PDF signing.</p>
      
      <!-- PDF Signing Component -->
      <app-pdf-signing></app-pdf-signing>
      
      <div class="demo-info">
        <h3>Instructions:</h3>
        <ol>
          <li>Upload a PDF document using the file selector</li>
          <li>Connect your signotec device</li>
          <li>Click on the PDF preview to position your signature</li>
          <li>Sign on your physical device when prompted</li>
          <li>Save the signed document to the database</li>
          <li>Download the signed PDF</li>
        </ol>
        
        <h3>Requirements:</h3>
        <ul>
          <li>signotec device connected to your computer</li>
          <li>signotec WebSocket server running</li>
          <li>Modern web browser with HTML5 support</li>
        </ul>
      </div>
    </div>
  `,
  styles: [`
    .demo-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    
    h1 {
      color: #2c3e50;
      text-align: center;
      margin-bottom: 10px;
    }
    
    p {
      text-align: center;
      color: #7f8c8d;
      margin-bottom: 40px;
    }
    
    .demo-info {
      margin-top: 40px;
      padding: 30px;
      background: #f8f9fa;
      border-radius: 12px;
      border: 1px solid #dee2e6;
    }
    
    .demo-info h3 {
      color: #2c3e50;
      margin-bottom: 15px;
    }
    
    .demo-info ol, .demo-info ul {
      color: #495057;
      line-height: 1.6;
    }
    
    .demo-info li {
      margin-bottom: 8px;
    }
  `]
})
export class PdfDemoComponent {}
