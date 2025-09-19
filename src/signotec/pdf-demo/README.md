# PDF Digital Signing Demo

This Angular component demonstrates how to integrate signotec devices for PDF digital signing. The component provides a complete workflow for uploading PDFs, connecting to signotec devices, capturing signatures, and saving signed documents.

## Features

- **PDF Upload**: Support for PDF file upload with preview
- **Device Connection**: WebSocket connection to signotec devices
- **Signature Capture**: Interactive signature placement and capture
- **Document Saving**: Save signed documents to database
- **Download**: Download signed PDF documents
- **Responsive UI**: Mobile-friendly interface

## Component Structure

```
pdf-demo/
├── pdf-signing.component.ts          # Main component
├── pdf-signing.component.html        # Component template
├── pdf-signing.component.scss        # Component styles
├── pdf-signing.models.ts             # TypeScript interfaces and enums
├── pdf.service.ts                    # PDF handling service
├── signotec-device.service.ts        # Device communication service
├── STPadServerLib-3.4.0.js          # Signotec library
└── README.md                         # This documentation
```

## Usage

### 1. Import the Component

```typescript
import { PdfSigningComponent } from './signotec/pdf-demo/pdf-signing.component';

@Component({
  imports: [PdfSigningComponent],
  // ...
})
export class YourComponent {}
```

### 2. Use in Template

```html
<app-pdf-signing></app-pdf-signing>
```

### 3. Required Assets

Make sure to copy the signotec library to your assets folder:
```
src/assets/signotec/STPadServerLib-3.4.0.js
```

## Workflow

### Step 1: PDF Upload
- User selects a PDF file
- File is validated and loaded into memory
- PDF preview is generated

### Step 2: Device Connection
- Connect to signotec device via WebSocket
- Verify device capabilities
- Display device information

### Step 3: Signature Capture
- User clicks on PDF preview to position signature
- Signature capture initiated on device
- User signs on physical device
- Signature data captured and displayed

### Step 4: Document Saving
- Create signed PDF document
- Save to database (mock implementation)
- Provide download option

## Configuration

### Device Settings
The component uses the following default settings based on the original demo:

```typescript
const deviceConfig = {
  field_name: "PDF Signature",
  custom_text: "Please sign the PDF document",
  encryption: "TRUE",
  sha256_dochash: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
  // ... other settings
};
```

### WebSocket Connection
Default WebSocket URI: `wss://local.signotecwebsocket.de:49494`

## Dependencies

### Required Angular Packages
- `@angular/core` (v19+)
- `@angular/common`
- `@angular/forms`
- `rxjs`

### External Libraries
- `STPadServerLib-3.4.0.js` (signotec WebSocket library)

## API Reference

### PdfSigningComponent

#### Properties
- `currentPdf: PdfFile | null` - Currently loaded PDF
- `deviceInfo: DeviceInfo | null` - Connected device information
- `isDeviceConnected: boolean` - Device connection status
- `signatures: SignatureInfo[]` - Applied signatures
- `workflowStatus: SigningWorkflowStatus` - Current workflow state

#### Methods
- `uploadPdf(file: File): Promise<PdfFile>` - Upload and process PDF
- `connectToDevice(): Promise<void>` - Connect to signotec device
- `startSignatureCapture(): Promise<void>` - Begin signature capture
- `saveSignedDocument(): Promise<void>` - Save to database
- `downloadSignedPdf(): Promise<void>` - Download signed PDF
- `resetWorkflow(): void` - Reset to initial state

### PdfService

#### Methods
- `uploadPdf(file: File): Promise<PdfFile>` - Process uploaded PDF
- `createSignedDocument(pdf: PdfFile, signatures: SignatureInfo[]): Promise<SignedPdfDocument>` - Create signed document
- `saveToDatabase(document: SignedPdfDocument): Promise<string>` - Save to database
- `downloadSignedPdf(document: SignedPdfDocument): void` - Download PDF

### SignotecDeviceService

#### Methods
- `connectToDevice(): Promise<DeviceInfo>` - Connect to device
- `captureSignature(position: SignaturePosition): Promise<SignatureInfo>` - Capture signature
- `disconnect(): void` - Disconnect from device
- `isConnected(): boolean` - Check connection status

## Models and Interfaces

### PdfFile
```typescript
interface PdfFile {
  file: File;
  name: string;
  size: number;
  url: string;
  uploadDate: Date;
  base64Data?: string;
}
```

### SignatureInfo
```typescript
interface SignatureInfo {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  signatureData: string;
  timestamp: Date;
  deviceInfo: DeviceInfo;
}
```

### SigningState
```typescript
enum SigningState {
  IDLE = 'idle',
  PDF_UPLOADED = 'pdf_uploaded',
  DEVICE_CONNECTING = 'device_connecting',
  DEVICE_CONNECTED = 'device_connected',
  SIGNING_IN_PROGRESS = 'signing_in_progress',
  SIGNATURE_COMPLETED = 'signature_completed',
  SAVING_TO_DATABASE = 'saving_to_database',
  COMPLETED = 'completed',
  ERROR = 'error'
}
```

## Error Handling

The component includes comprehensive error handling for:
- Invalid PDF files
- Device connection failures
- Signature capture errors
- Database save failures
- Network timeouts

## Security Considerations

- PDF files are processed in memory
- Signature data is encrypted using device certificates
- Document hashes ensure integrity
- WebSocket connections use secure protocols

## Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Development Notes

### Mock Implementations
- PDF rendering uses canvas placeholder (integrate PDF.js for full functionality)
- Database saving is simulated (implement actual backend API)
- Document hash generation is simplified (use proper cryptographic functions)

### Production Considerations
- Implement proper PDF.js integration for real PDF rendering
- Add backend API for document storage
- Implement proper error logging and monitoring
- Add unit and integration tests
- Configure proper WebSocket security

## Troubleshooting

### Common Issues

1. **Device Connection Failed**
   - Ensure signotec device software is running
   - Check WebSocket URL configuration
   - Verify firewall settings

2. **PDF Upload Failed**
   - Check file size limits
   - Verify file is valid PDF
   - Check browser file API support

3. **Signature Capture Timeout**
   - Increase timeout values
   - Check device responsiveness
   - Verify device is not in use by another application

### Debug Mode
Enable debug panel in template by changing `*ngIf="false"` to `*ngIf="true"` to see component state information.

## License

This component is based on the signotec demo code and is provided for demonstration purposes. Please check signotec licensing terms for production use.
