import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { PdfService } from './pdf.service';
import { SignotecDeviceService } from './signotec-device.service';
import {
  PdfFile,
  SignedPdfDocument,
  SignatureInfo,
  SigningState,
  SigningWorkflowStatus,
  SignaturePosition,
  DeviceInfo
} from './pdf-signing.models';

/**
 * Angular component for PDF signing with signotec device
 * Handles PDF upload, device connection, signature capture, and document saving
 */
@Component({
  selector: 'app-pdf-signing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pdf-signing.component.html',
  styleUrls: ['./pdf-signing.component.scss']
})
export class PdfSigningComponent implements OnInit, OnDestroy {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('pdfCanvas') pdfCanvas!: ElementRef<HTMLCanvasElement>;

  // PDF.js related
  private pdfDocument: any = null;
  currentPage = 1;
  totalPages = 0;
  private renderScale = 1.5;

  // Component state
  currentPdf: PdfFile | null = null;
  deviceInfo: DeviceInfo | null = null;
  isDeviceConnected = false;
  signatures: SignatureInfo[] = [];
  workflowStatus: SigningWorkflowStatus = {
    state: SigningState.IDLE,
    message: 'Ready to upload PDF',
    progress: 0
  };

  // UI state
  showPdfPreview = false;
  selectedSignaturePosition: SignaturePosition | null = null;
  isSignatureInProgress = false;
  signaturePlaceholder: { x: number, y: number, width: number, height: number } | null = null;

  // Subscriptions
  private subscriptions: Subscription[] = [];

  // Expose enums to template
  readonly SigningState = SigningState;

  constructor(
    private pdfService: PdfService,
    private signotecService: SignotecDeviceService
  ) {}

  ngOnInit(): void {
    this.initializeSubscriptions();
    this.loadSignotecLibrary();
  }

  ngOnDestroy(): void {
    this.cleanupSubscriptions();
    this.signotecService.disconnect();
    if (this.currentPdf) {
      this.pdfService.removeUploadedPdf(this.currentPdf);
    }
  }

  /**
   * Initialize component subscriptions
   */
  private initializeSubscriptions(): void {
    // Subscribe to device connection status
    this.subscriptions.push(
      this.signotecService.getConnectionStatus().subscribe((isConnected: boolean) => {
        this.isDeviceConnected = isConnected;
        if (isConnected) {
          this.updateWorkflowStatus(SigningState.DEVICE_CONNECTED, 'Device connected successfully', 40);
        }
      })
    );

    // Subscribe to device info
    this.subscriptions.push(
      this.signotecService.getDeviceInfo().subscribe((deviceInfo: DeviceInfo | null) => {
        this.deviceInfo = deviceInfo;
      })
    );

    // Subscribe to signature data
    this.subscriptions.push(
      this.signotecService.getSignatureData().subscribe((signatureData: string | null) => {
        if (signatureData && this.selectedSignaturePosition) {
          this.onSignatureCaptured(signatureData);
        }
      })
    );

    // Subscribe to device button events
    this.subscriptions.push(
      this.signotecService.getDeviceButtonEvents().subscribe((event: any) => {
        if (event) {
          this.onDeviceButtonPressed(event);
        }
      })
    );
  }

  /**
   * Load signotec library script
   */
  private loadSignotecLibrary(): void {
    // STPadServerLib-3.4.0.j has been included in angular.json assets
    // so it will be available globally

    // const script = document.createElement('script');
    // script.src = '/src/signotec/pdf-demo/STPadServerLib-3.4.0.js';
    // script.onload = () => {
    //   console.log('Signotec library loaded');
    // };
    // script.onerror = () => {
    //   console.error('Failed to load Signotec library');
    //   this.updateWorkflowStatus(SigningState.ERROR, 'Failed to load signing library', 0);
    // };
    // document.head.appendChild(script);
  }

  /**
   * Handle file selection
   */
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.uploadPdf(file);
    }
  }

  /**
   * Upload PDF file
   */
  async uploadPdf(file: File): Promise<void> {
    try {
      this.updateWorkflowStatus(SigningState.PDF_UPLOADED, 'Uploading PDF...', 10);
      
      this.currentPdf = await this.pdfService.uploadPdf(file);
      this.showPdfPreview = true;
      this.signatures = [];
      
      this.updateWorkflowStatus(SigningState.PDF_UPLOADED, 'PDF uploaded successfully', 20);
      
      // Render PDF preview
      await this.renderPdfPreview();
      
    } catch (error) {
      console.error('Error uploading PDF:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Upload failed: ${error}`, 0);
    }
  }

  /**
   * Render PDF preview on canvas
   */
  private async renderPdfPreview(): Promise<void> {
    if (!this.currentPdf || !this.pdfCanvas) {
      return;
    }

    try {
      const canvas = this.pdfCanvas.nativeElement;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      // Create an enhanced PDF preview placeholder
      // In production, you would integrate with PDF.js or use an iframe with PDF viewer
      this.renderEnhancedPreview();
      
    } catch (error) {
      console.error('Error rendering PDF preview:', error);
      this.renderFallbackPreview();
    }
  }

  /**
   * Render enhanced PDF preview with interactive features
   */
  private renderEnhancedPreview(): void {
    if (!this.currentPdf || !this.pdfCanvas) {
      return;
    }

    const canvas = this.pdfCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      return;
    }

    // Set canvas size for A4 proportions
    canvas.width = 600;
    canvas.height = 800;
    this.totalPages = 1; // For demo purposes, assume single page
    
    // Draw white background with subtle shadow
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(5, 5, canvas.width, canvas.height);
    
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width - 5, canvas.height - 5);
    
    // Draw border
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width - 5, canvas.height - 5);
    
    // Draw document header
    ctx.fillStyle = '#495057';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Document Preview', canvas.width / 2, 60);
    
    ctx.font = '16px Arial';
    ctx.fillText(`${this.currentPdf.name}`, canvas.width / 2, 90);
    ctx.fillText(`Size: ${(this.currentPdf.size / 1024).toFixed(1)} KB`, canvas.width / 2, 115);
    
    // Draw content lines to simulate document text
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = 1;
    ctx.textAlign = 'left';
    
    const startY = 160;
    const lineHeight = 20;
    const margin = 40;
    
    // Draw simulated text lines
    for (let i = 0; i < 25; i++) {
      const y = startY + (i * lineHeight);
      const lineWidth = Math.random() * (canvas.width - margin * 2 - 100) + 100;
      
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(margin + lineWidth, y);
      ctx.stroke();
    }
    
    // Draw signature instruction area
    ctx.fillStyle = 'rgba(0, 123, 255, 0.1)';
    ctx.fillRect(margin, 600, canvas.width - margin * 2, 120);
    
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.strokeRect(margin, 600, canvas.width - margin * 2, 120);
    
    ctx.fillStyle = '#007bff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.setLineDash([]);
    ctx.fillText('Click anywhere in this document to place your signature', canvas.width / 2, 650);
    
    ctx.font = '14px Arial';
    ctx.fillText('Interactive signing area - click to select position', canvas.width / 2, 675);
    
    // Re-draw any existing signatures
    this.redrawSignatures();
    
    // Draw signature placeholder if active
    if (this.signaturePlaceholder) {
      this.drawSignaturePlaceholder(this.signaturePlaceholder);
    }
  }

  /**
   * Render fallback preview when PDF.js fails
   */
  private renderFallbackPreview(): void {
    if (!this.currentPdf || !this.pdfCanvas) {
      return;
    }

    const canvas = this.pdfCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      return;
    }

    // Set canvas size
    canvas.width = 600;
    canvas.height = 800;
    
    // Draw white background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw border
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
    
    // Draw placeholder text
    ctx.fillStyle = '#333';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PDF Preview', canvas.width / 2, 50);
    
    ctx.font = '16px Arial';
    ctx.fillText(`File: ${this.currentPdf.name}`, canvas.width / 2, 100);
    ctx.fillText(`Size: ${(this.currentPdf.size / 1024).toFixed(1)} KB`, canvas.width / 2, 130);
    
    // Draw signature area placeholder
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(150, 400, 300, 100);
    
    ctx.fillStyle = '#007bff';
    ctx.font = '14px Arial';
    ctx.fillText('Click anywhere to place signature', canvas.width / 2, 455);
  }

  /**
   * Connect to signotec device
   */
  async connectToDevice(): Promise<void> {
    try {
      this.updateWorkflowStatus(SigningState.DEVICE_CONNECTING, 'Connecting to device...', 30);
      
      // DON'T enable mock mode - use real device
      // this.signotecService.enableMockMode();
      
      await this.signotecService.connectToDevice();
      
      // Device connection status will be updated via subscription
    } catch (error) {
      console.error('Error connecting to device:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Connection failed: ${error}`, 0);
    }
  }

  /**
   * Convert canvas coordinates to PDF coordinates
   */
  private canvasToPdfCoordinates(canvasX: number, canvasY: number): { x: number, y: number } {
    if (!this.pdfDocument || !this.pdfCanvas) {
      return { x: canvasX, y: canvasY };
    }

    const canvas = this.pdfCanvas.nativeElement;
    
    // Calculate the scale factor based on current rendering
    const scaleX = canvas.width / (canvas.width / this.renderScale);
    const scaleY = canvas.height / (canvas.height / this.renderScale);
    
    // Convert to PDF coordinates (PDF coordinate system has origin at bottom-left)
    const pdfX = canvasX / this.renderScale;
    const pdfY = (canvas.height - canvasY) / this.renderScale; // Flip Y axis
    
    return { x: pdfX, y: pdfY };
  }

  /**
   * Convert PDF coordinates to canvas coordinates
   */
  private pdfToCanvasCoordinates(pdfX: number, pdfY: number): { x: number, y: number } {
    if (!this.pdfCanvas) {
      return { x: pdfX, y: pdfY };
    }

    const canvas = this.pdfCanvas.nativeElement;
    
    // Convert from PDF coordinates to canvas coordinates
    const canvasX = pdfX * this.renderScale;
    const canvasY = canvas.height - (pdfY * this.renderScale); // Flip Y axis
    
    return { x: canvasX, y: canvasY };
  }

  /**
   * Handle canvas click for signature positioning
   */
  onCanvasClick(event: MouseEvent): void {
    if (!this.currentPdf || !this.isDeviceConnected || this.isSignatureInProgress) {
      return;
    }

    const canvas = this.pdfCanvas.nativeElement;
    const rect = canvas.getBoundingClientRect();
    
    // Get canvas coordinates
    const canvasX = event.clientX - rect.left;
    const canvasY = event.clientY - rect.top;
    
    // Clear any existing placeholder
    this.clearSignaturePlaceholder();
    
    // Create signature placeholder
    const signatureWidth = 200;
    const signatureHeight = 80;
    
    // Center the signature on the click point
    const placeholderCanvasX = canvasX - signatureWidth / 2;
    const placeholderCanvasY = canvasY - signatureHeight / 2;
    
    // Ensure placeholder stays within canvas bounds
    const boundedCanvasX = Math.max(0, Math.min(placeholderCanvasX, canvas.width - signatureWidth));
    const boundedCanvasY = Math.max(0, Math.min(placeholderCanvasY, canvas.height - signatureHeight));
    
    this.signaturePlaceholder = {
      x: boundedCanvasX,
      y: boundedCanvasY,
      width: signatureWidth,
      height: signatureHeight
    };
    
    // Draw the placeholder
    this.drawSignaturePlaceholder(this.signaturePlaceholder);
    
    // Convert to PDF coordinates for storage
    const pdfTopLeft = this.canvasToPdfCoordinates(boundedCanvasX, boundedCanvasY);
    const pdfBottomRight = this.canvasToPdfCoordinates(
      boundedCanvasX + signatureWidth, 
      boundedCanvasY + signatureHeight
    );
    
    // Set signature position in PDF coordinates
    this.selectedSignaturePosition = {
      pageNumber: this.currentPage,
      x: pdfTopLeft.x,
      y: pdfBottomRight.y, // Use bottom coordinate for PDF coordinate system
      width: pdfBottomRight.x - pdfTopLeft.x,
      height: pdfTopLeft.y - pdfBottomRight.y
    };

    console.log('Signature position selected (PDF coordinates):', this.selectedSignaturePosition);
    console.log('Placeholder position (Canvas coordinates):', this.signaturePlaceholder);
  }

  /**
   * Draw signature placeholder on canvas
   */
  private drawSignaturePlaceholder(placeholder: { x: number, y: number, width: number, height: number }): void {
    const canvas = this.pdfCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;

    // Draw placeholder rectangle
    ctx.fillStyle = 'rgba(0, 123, 255, 0.1)';
    ctx.fillRect(placeholder.x, placeholder.y, placeholder.width, placeholder.height);
    
    // Draw dashed border
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(placeholder.x, placeholder.y, placeholder.width, placeholder.height);
    
    // Draw text
    ctx.fillStyle = '#007bff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.setLineDash([]);
    ctx.fillText(
      'Click to Sign Here', 
      placeholder.x + placeholder.width / 2, 
      placeholder.y + placeholder.height / 2 - 5
    );
    ctx.fillText(
      'Tap "Start Signing"', 
      placeholder.x + placeholder.width / 2, 
      placeholder.y + placeholder.height / 2 + 15
    );
  }

  /**
   * Clear signature placeholder
   */
  clearSignaturePlaceholder(): void {
    if (this.signaturePlaceholder) {
      // Re-render the enhanced preview to clear the placeholder
      this.renderEnhancedPreview();
      this.signaturePlaceholder = null;
      this.selectedSignaturePosition = null;
    }
  }

  /**
   * Redraw all existing signatures on the current page
   */
  private redrawSignatures(): void {
    if (!this.signatures || this.signatures.length === 0) {
      return;
    }

    // Filter signatures for current page and redraw them
    const pageSignatures = this.signatures.filter(sig => sig.pageNumber === this.currentPage);
    pageSignatures.forEach(signature => {
      this.drawSignatureOnCanvas(signature);
    });
  }

  /**
   * Navigate to previous page
   */
  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.clearSignaturePlaceholder();
      this.renderEnhancedPreview();
    }
  }

  /**
   * Navigate to next page
   */
  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.clearSignaturePlaceholder();
      this.renderEnhancedPreview();
    }
  }

  /**
   * Check if can go to previous page
   */
  canGoToPreviousPage(): boolean {
    return this.currentPage > 1;
  }

  /**
   * Check if can go to next page
   */
  canGoToNextPage(): boolean {
    return this.currentPage < this.totalPages;
  }

  /**
   * Start signature capture process
   */
  async startSignatureCapture(): Promise<void> {
    if (!this.selectedSignaturePosition || !this.isDeviceConnected) {
      return;
    }

    try {
      this.isSignatureInProgress = true;
      this.updateWorkflowStatus(SigningState.SIGNING_IN_PROGRESS, 'Please sign on the device screen, then click Confirm', 60);

      // Start signature capture (this will show signing interface on device but not auto-confirm)
      const pendingSignature = await this.signotecService.captureSignature(this.selectedSignaturePosition);
      
      // The signature is now pending - user needs to complete signing and click Confirm
      console.log('Signature started on device - waiting for user to complete and confirm');
      
      // Don't add to signatures array yet - wait for confirmation
      
    } catch (error) {
      console.error('Error starting signature capture:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Signature capture failed: ${error}`, 0);
      this.isSignatureInProgress = false;
      this.selectedSignaturePosition = null;
    }
  }

  /**
   * Confirm the signature after user has signed on device
   */
  async confirmSignature(): Promise<void> {
    console.log('Browser confirm button clicked, isSignatureInProgress:', this.isSignatureInProgress);
    
    if (!this.isSignatureInProgress) {
      console.log('No signature in progress, ignoring confirm button');
      return;
    }

    try {
      this.updateWorkflowStatus(SigningState.SIGNING_IN_PROGRESS, 'Confirming signature...', 70);

      // Confirm the signature and get the final result
      const signatureInfo = await this.signotecService.confirmSignature();
      
      // Now add to signatures array
      this.signatures.push(signatureInfo);
      
      this.updateWorkflowStatus(SigningState.SIGNATURE_COMPLETED, 'Signature captured successfully', 80);
      
      // Draw signature on canvas
      console.log('About to draw signature on canvas');
      this.drawSignatureOnCanvas(signatureInfo);
      
      console.log('Total signatures:', this.signatures.length);
      
    } catch (error) {
      console.error('Error confirming signature:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Signature confirmation failed: ${error}`, 0);
    } finally {
      this.isSignatureInProgress = false;
      this.selectedSignaturePosition = null;
    }
  }

  /**
   * Cancel the current signature capture
   */
  async cancelSignature(): Promise<void> {
    console.log('Browser cancel button clicked, isSignatureInProgress:', this.isSignatureInProgress);
    
    if (!this.isSignatureInProgress) {
      console.log('No signature in progress, ignoring cancel button');
      return;
    }

    try {
      this.updateWorkflowStatus(SigningState.SIGNING_IN_PROGRESS, 'Cancelling signature...', 30);

      // Cancel the signature on the device
      await this.signotecService.cancelSignature();
      
      this.updateWorkflowStatus(SigningState.DEVICE_CONNECTED, 'Signature cancelled', 40);
      
    } catch (error) {
      console.error('Error cancelling signature:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Signature cancellation failed: ${error}`, 0);
    } finally {
      this.isSignatureInProgress = false;
      this.selectedSignaturePosition = null;
    }
  }

  /**
   * Handle device button press events
   */
  private onDeviceButtonPressed(event: any): void {
    console.log('Device button pressed:', event);
    
    switch (event.action) {
      case 'confirm':
        if (event.signatureInfo) {
          // Device confirm button was pressed and signature was captured
          this.onDeviceSignatureConfirmed(event.signatureInfo);
        } else if (event.error) {
          console.error('Device confirm failed:', event.error);
          this.updateWorkflowStatus(SigningState.ERROR, `Device confirmation failed: ${event.error}`, 0);
          this.isSignatureInProgress = false;
          this.selectedSignaturePosition = null;
        }
        break;
        
      case 'cancel':
        // Device cancel button was pressed
        this.onDeviceSignatureCancelled();
        break;
        
      case 'retry':
        // Device retry button was pressed
        this.onDeviceSignatureRetry();
        break;
        
      default:
        console.warn('Unknown device button action:', event.action);
    }
  }

  /**
   * Handle device confirm button press - signature was confirmed on device
   */
  private onDeviceSignatureConfirmed(signatureInfo: SignatureInfo): void {
    console.log('Processing device-confirmed signature:', signatureInfo);
    
    // Add to signatures array
    this.signatures.push(signatureInfo);
    
    this.updateWorkflowStatus(SigningState.SIGNATURE_COMPLETED, 'Signature captured successfully', 80);
    
    // Draw signature on canvas
    this.drawSignatureOnCanvas(signatureInfo);
    
    console.log('Total signatures:', this.signatures.length);
    
    // Reset state
    this.isSignatureInProgress = false;
    this.selectedSignaturePosition = null;
  }

  /**
   * Handle device cancel button press
   */
  private onDeviceSignatureCancelled(): void {
    console.log('Signature cancelled on device');
    
    this.updateWorkflowStatus(SigningState.DEVICE_CONNECTED, 'Signature cancelled', 40);
    
    // Reset state
    this.isSignatureInProgress = false;
    this.selectedSignaturePosition = null;
  }

  /**
   * Handle device retry button press
   */
  private onDeviceSignatureRetry(): void {
    console.log('Retry requested on device');
    
    // Keep the signing interface active, just update the message
    this.updateWorkflowStatus(SigningState.SIGNING_IN_PROGRESS, 'Please sign again on the device screen', 60);
  }

  /**
   * Handle signature captured event
   */
  private onSignatureCaptured(signatureData: string): void {
    console.log('Signature captured:', signatureData);
    // Signature processing is handled in startSignatureCapture method
  }

  /**
   * Draw signature on canvas preview
   */
  private drawSignatureOnCanvas(signature: SignatureInfo): void {
    console.log('Drawing signature on canvas:', signature);
    const canvas = this.pdfCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      console.error('Canvas context not available');
      return;
    }

    // Convert PDF coordinates to canvas coordinates
    const topLeft = this.pdfToCanvasCoordinates(signature.x, signature.y + signature.height);
    const bottomRight = this.pdfToCanvasCoordinates(signature.x + signature.width, signature.y);
    
    const canvasX = topLeft.x;
    const canvasY = topLeft.y;
    const canvasWidth = bottomRight.x - topLeft.x;
    const canvasHeight = bottomRight.y - topLeft.y;

    console.log('Canvas drawing position:', { canvasX, canvasY, canvasWidth, canvasHeight });
    console.log('Original PDF signature position:', signature.x, signature.y, signature.width, signature.height);

    // Ensure signature fits within canvas bounds
    const maxWidth = Math.min(canvasWidth, canvas.width - canvasX - 10);
    const maxHeight = Math.min(canvasHeight, canvas.height - canvasY - 10);
    const adjustedWidth = Math.max(maxWidth, 100); // Minimum width
    const adjustedHeight = Math.max(maxHeight, 50); // Minimum height
    
    // Adjust position if needed
    const adjustedX = Math.min(canvasX, canvas.width - adjustedWidth - 5);
    const adjustedY = Math.min(canvasY, canvas.height - adjustedHeight - 5);
    
    console.log('Adjusted signature bounds:', adjustedX, adjustedY, adjustedWidth, adjustedHeight);

    // Check if we have actual signature image data
    if (signature.imageData && signature.imageData.startsWith('data:image/')) {
      console.log('Rendering signature image from imageData...');
      // Create an image element to load the signature
      const img = new Image();
      img.onload = () => {
        console.log('Image loaded successfully, drawing on canvas');
        
        // Draw the actual signature image
        ctx.drawImage(img, adjustedX, adjustedY, adjustedWidth, adjustedHeight);
        
        // Add a border to indicate signature area
        ctx.strokeStyle = '#28a745';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.strokeRect(adjustedX, adjustedY, adjustedWidth, adjustedHeight);
        
        console.log('Signature image drawn successfully at position:', adjustedX, adjustedY);
      };
      img.onerror = (error) => {
        console.error('Failed to load signature image:', error);
        // Keep the fallback rectangle
        this.drawFallbackSignature(ctx, { 
          ...signature, 
          x: adjustedX, 
          y: adjustedY, 
          width: adjustedWidth, 
          height: adjustedHeight 
        });
      };
      img.src = signature.imageData;
    } else if (signature.signatureData && signature.signatureData.startsWith('data:image/')) {
      console.log('Rendering signature image from signatureData...');
      // Fallback to signatureData if imageData is not available
      const img = new Image();
      img.onload = () => {
        console.log('Image loaded successfully, drawing on canvas');
        
        // Draw the actual signature image
        ctx.drawImage(img, adjustedX, adjustedY, adjustedWidth, adjustedHeight);
        
        // Add a border to indicate signature area
        ctx.strokeStyle = '#28a745';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.strokeRect(adjustedX, adjustedY, adjustedWidth, adjustedHeight);
        
        console.log('Signature image drawn successfully at position:', adjustedX, adjustedY);
      };
      img.onerror = (error) => {
        console.error('Failed to load signature image:', error);
        // Keep the fallback rectangle
        this.drawFallbackSignature(ctx, { 
          ...signature, 
          x: adjustedX, 
          y: adjustedY, 
          width: adjustedWidth, 
          height: adjustedHeight 
        });
      };
      img.src = signature.signatureData;
    } else {
      console.log('No valid signature image data, drawing fallback');
      console.log('signatureData:', signature.signatureData ? signature.signatureData.substring(0, 50) + '...' : 'none');
      console.log('imageData:', signature.imageData ? signature.imageData.substring(0, 50) + '...' : 'none');
      this.drawFallbackSignature(ctx, { 
        ...signature, 
        x: adjustedX, 
        y: adjustedY, 
        width: adjustedWidth, 
        height: adjustedHeight 
      });
    }
  }

  /**
   * Draw fallback signature placeholder
   */
  private drawFallbackSignature(ctx: CanvasRenderingContext2D, signature: SignatureInfo): void {
    // Fallback: Draw signature placeholder for non-image data
    ctx.fillStyle = 'rgba(0, 123, 255, 0.2)';
    ctx.fillRect(signature.x, signature.y, signature.width, signature.height);
    
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.strokeRect(signature.x, signature.y, signature.width, signature.height);
    
    ctx.fillStyle = '#007bff';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Signature Applied', 
      signature.x + signature.width / 2, 
      signature.y + signature.height / 2
    );
  }

  /**
   * Save signed document to database
   */
  async saveSignedDocument(): Promise<void> {
    if (!this.currentPdf || this.signatures.length === 0) {
      return;
    }

    try {
      this.updateWorkflowStatus(SigningState.SAVING_TO_DATABASE, 'Saving document...', 90);
      
      const signedDocument = await this.pdfService.createSignedDocument(this.currentPdf, this.signatures);
      const documentId = await this.pdfService.saveToDatabase(signedDocument);
      
      this.updateWorkflowStatus(SigningState.COMPLETED, `Document saved successfully (ID: ${documentId})`, 100);
      
      console.log('Document saved with ID:', documentId);
      
    } catch (error) {
      console.error('Error saving document:', error);
      this.updateWorkflowStatus(SigningState.ERROR, `Save failed: ${error}`, 0);
    }
  }

  /**
   * Download signed PDF
   */
  async downloadSignedPdf(): Promise<void> {
    if (!this.currentPdf || this.signatures.length === 0) {
      return;
    }

    try {
      const signedDocument = await this.pdfService.createSignedDocument(this.currentPdf, this.signatures);
      this.pdfService.downloadSignedPdf(signedDocument);
    } catch (error) {
      console.error('Error downloading signed PDF:', error);
    }
  }

  /**
   * Reset the signing workflow
   */
  resetWorkflow(): void {
    this.currentPdf = null;
    this.signatures = [];
    this.showPdfPreview = false;
    this.selectedSignaturePosition = null;
    this.isSignatureInProgress = false;
    
    this.updateWorkflowStatus(SigningState.IDLE, 'Ready to upload PDF', 0);
    
    // Clear file input
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  /**
   * Update workflow status
   */
  private updateWorkflowStatus(state: SigningState, message: string, progress: number): void {
    this.workflowStatus = { state, message, progress };
  }

  /**
   * Clean up subscriptions
   */
  private cleanupSubscriptions(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.subscriptions = [];
  }

  /**
   * Get status color for UI
   */
  getStatusColor(): string {
    switch (this.workflowStatus.state) {
      case SigningState.ERROR:
        return 'danger';
      case SigningState.COMPLETED:
        return 'success';
      case SigningState.SIGNING_IN_PROGRESS:
      case SigningState.DEVICE_CONNECTING:
      case SigningState.SAVING_TO_DATABASE:
        return 'warning';
      default:
        return 'primary';
    }
  }

  /**
   * Check if actions are available
   */
  canConnectDevice(): boolean {
    return this.workflowStatus.state === SigningState.PDF_UPLOADED && !this.isDeviceConnected;
  }

  canSign(): boolean {
    return this.workflowStatus.state === SigningState.DEVICE_CONNECTED && !this.isSignatureInProgress;
  }

  canSave(): boolean {
    return this.workflowStatus.state === SigningState.SIGNATURE_COMPLETED && this.signatures.length > 0;
  }

  canDownload(): boolean {
    return this.workflowStatus.state === SigningState.COMPLETED || 
           (this.signatures.length > 0 && this.workflowStatus.state === SigningState.SIGNATURE_COMPLETED);
  }
}
