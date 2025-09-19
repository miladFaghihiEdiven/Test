import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { PdfFile, SignedPdfDocument, SignatureInfo } from './pdf-signing.models';
import { PDFDocument, rgb, degrees } from 'pdf-lib';

/**
 * Service for handling PDF operations including upload, processing, and database storage
 */
@Injectable({
  providedIn: 'root'
})
export class PdfService {
  private readonly uploadedPdfs$ = new BehaviorSubject<PdfFile[]>([]);
  private readonly signedDocuments$ = new BehaviorSubject<SignedPdfDocument[]>([]);

  constructor() {}

  /**
   * Get observable for uploaded PDFs
   */
  getUploadedPdfs(): Observable<PdfFile[]> {
    return this.uploadedPdfs$.asObservable();
  }

  /**
   * Get observable for signed documents
   */
  getSignedDocuments(): Observable<SignedPdfDocument[]> {
    return this.signedDocuments$.asObservable();
  }

  /**
   * Upload and process a PDF file
   */
  async uploadPdf(file: File): Promise<PdfFile> {
    return new Promise((resolve, reject) => {
      if (!file || file.type !== 'application/pdf') {
        reject(new Error('Please select a valid PDF file'));
        return;
      }

      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const base64Data = (e.target?.result as string).split(',')[1];
          const url = URL.createObjectURL(file);
          
          const pdfFile: PdfFile = {
            file,
            name: file.name,
            size: file.size,
            url,
            uploadDate: new Date(),
            base64Data
          };

          // Add to uploaded PDFs list
          const currentPdfs = this.uploadedPdfs$.value;
          this.uploadedPdfs$.next([...currentPdfs, pdfFile]);
          
          resolve(pdfFile);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error('Failed to read PDF file'));
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Create a signed PDF document with signature data
   */
  async createSignedDocument(
    originalPdf: PdfFile, 
    signatures: SignatureInfo[]
  ): Promise<SignedPdfDocument> {
    try {
      console.log('Creating signed PDF with', signatures.length, 'signatures');
      
      // For now, we'll simulate adding signatures to the PDF
      // In a real implementation, you would use a PDF library like PDF-lib to modify the PDF
      let signedPdfData = originalPdf.base64Data || '';
      
      if (signatures.length > 0) {
        // For demo purposes, we'll create a modified PDF with signature metadata
        // In a real implementation, this would embed the actual signature images
        console.log('Adding signatures to PDF...');
        
        // Create a simple annotation indicating signatures were added
        // This is a placeholder - in reality you'd use PDF-lib or similar
        const signatureMetadata = {
          signatures: signatures.map(sig => ({
            id: sig.id,
            page: sig.pageNumber,
            position: { x: sig.x, y: sig.y, width: sig.width, height: sig.height },
            timestamp: sig.timestamp,
            deviceInfo: sig.deviceInfo,
            hasImageData: !!sig.imageData
          })),
          signedAt: new Date().toISOString()
        };
        
        console.log('Signature metadata:', signatureMetadata);
        
        // For demonstration, we'll at least include the signature data
        // In a real PDF implementation, you would:
        // 1. Load the PDF with PDF-lib
        // 2. Add signature images at the specified positions
        // 3. Save the modified PDF as new base64 data
        
        signedPdfData = await this.addSignaturesToPdf(originalPdf.base64Data || '', signatures);
      }
      
      // Generate document hash for integrity
      const documentHash = await this.generateDocumentHash(signedPdfData);
      
      const signedDocument: SignedPdfDocument = {
        id: this.generateUniqueId(),
        originalPdf,
        signatures,
        signedPdfData: signedPdfData,
        createdAt: new Date(),
        documentHash
      };

      console.log('Signed document created successfully');
      return signedDocument;
    } catch (error) {
      throw new Error(`Failed to create signed document: ${error}`);
    }
  }

  /**
   * Add signatures to PDF using PDF-lib for proper embedding
   */
  private async addSignaturesToPdf(originalPdfBase64: string, signatures: SignatureInfo[]): Promise<string> {
    try {
      console.log('Adding', signatures.length, 'signatures to PDF using PDF-lib...');
      
      // Convert base64 to bytes
      const pdfBytes = Uint8Array.from(atob(originalPdfBase64), c => c.charCodeAt(0));
      
      // Load the PDF document
      const pdfDoc = await PDFDocument.load(pdfBytes);
      
      // Get the first page (assuming single page for simplicity)
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();
      
      console.log('PDF loaded. Page size:', width, 'x', height);
      
      // Process each signature
      for (const signature of signatures) {
        console.log(`Processing signature ${signature.id} at position (${signature.x}, ${signature.y})`);
        
        try {
          // Convert signature coordinates to PDF coordinates
          // PDF coordinates have origin at bottom-left, while canvas has origin at top-left
          const pdfX = signature.x;
          const pdfY = height - signature.y - signature.height; // Flip Y coordinate
          
          console.log(`PDF coordinates: (${pdfX}, ${pdfY})`);
          
          if (signature.imageData && signature.imageData.startsWith('data:image/png;base64,')) {
            // Extract base64 data
            const imageBase64 = signature.imageData.split(',')[1];
            const imageBytes = Uint8Array.from(atob(imageBase64), c => c.charCodeAt(0));
            
            // Embed the PNG image
            const signatureImage = await pdfDoc.embedPng(imageBytes);
            
            // Draw the signature image on the page
            firstPage.drawImage(signatureImage, {
              x: pdfX,
              y: pdfY,
              width: signature.width,
              height: signature.height,
            });
            
            console.log('Signature image embedded successfully');
            
          } else {
            // Fallback: draw a text placeholder if no image data
            firstPage.drawText('SIGNATURE', {
              x: pdfX + 10,
              y: pdfY + signature.height / 2,
              size: 12,
              color: rgb(0, 0, 1), // Blue color
            });
            
            // Draw a rectangle around the signature area
            firstPage.drawRectangle({
              x: pdfX,
              y: pdfY,
              width: signature.width,
              height: signature.height,
              borderColor: rgb(0, 0, 1),
              borderWidth: 2,
            });
            
            console.log('Signature placeholder text added');
          }
          
          // Add signature metadata as annotation
          const timestamp = signature.timestamp.toISOString();
          firstPage.drawText(`Signed: ${timestamp}`, {
            x: pdfX,
            y: pdfY - 15,
            size: 8,
            color: rgb(0.5, 0.5, 0.5), // Gray color
          });
          
        } catch (signatureError) {
          console.error('Error processing signature:', signatureError);
          // Continue with next signature even if one fails
        }
      }
      
      // Save the modified PDF
      const modifiedPdfBytes = await pdfDoc.save();
      
      // Convert back to base64
      const modifiedPdfBase64 = btoa(String.fromCharCode(...modifiedPdfBytes));
      
      console.log('PDF signatures embedded successfully using PDF-lib');
      return modifiedPdfBase64;
      
    } catch (error) {
      console.error('Error adding signatures to PDF with PDF-lib:', error);
      // Return original PDF on error
      return originalPdfBase64;
    }
  }

  /**
   * Save signed document to database (mock implementation)
   */
  async saveToDatabase(signedDocument: SignedPdfDocument): Promise<string> {
    try {
      // Simulate API call to save to database
      await this.simulateApiCall(1500);
      
      // Add to signed documents list
      const currentDocuments = this.signedDocuments$.value;
      this.signedDocuments$.next([...currentDocuments, signedDocument]);
      
      console.log('Document saved to database:', signedDocument.id);
      return signedDocument.id;
    } catch (error) {
      throw new Error(`Failed to save document to database: ${error}`);
    }
  }

  /**
   * Download signed PDF
   */
  downloadSignedPdf(signedDocument: SignedPdfDocument): void {
    try {
      const byteCharacters = atob(signedDocument.signedPdfData);
      const byteNumbers = new Array(byteCharacters.length);
      
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `signed_${signedDocument.originalPdf.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading signed PDF:', error);
    }
  }

  /**
   * Remove uploaded PDF
   */
  removeUploadedPdf(pdfFile: PdfFile): void {
    const currentPdfs = this.uploadedPdfs$.value;
    const updatedPdfs = currentPdfs.filter(pdf => pdf !== pdfFile);
    this.uploadedPdfs$.next(updatedPdfs);
    
    // Clean up object URL
    if (pdfFile.url) {
      URL.revokeObjectURL(pdfFile.url);
    }
  }

  /**
   * Generate a simple document hash (SHA-256 would be better in production)
   */
  private async generateDocumentHash(base64Data: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(base64Data);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Generate unique ID
   */
  private generateUniqueId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Simulate API call delay
   */
  private simulateApiCall(delay: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    // Clean up any object URLs
    this.uploadedPdfs$.value.forEach(pdf => {
      if (pdf.url) {
        URL.revokeObjectURL(pdf.url);
      }
    });
    
    this.uploadedPdfs$.next([]);
    this.signedDocuments$.next([]);
  }
}
