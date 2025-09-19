/**
 * PDF Signing Models and Interfaces
 * Contains all type definitions for PDF signing workflow with signotec device
 */

/**
 * Interface for PDF file information
 */
export interface PdfFile {
  file: File;
  name: string;
  size: number;
  url: string;
  uploadDate: Date;
  base64Data?: string;
}

/**
 * Interface for signature information
 */
export interface SignatureInfo {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  signatureData: string; // Base64 encoded signature data
  imageData?: string; // Base64 encoded signature image (PNG)
  timestamp: Date;
  deviceInfo: DeviceInfo;
  isPending?: boolean; // True if signature capture is in progress
}

/**
 * Interface for device connection information
 */
export interface DeviceInfo {
  deviceId: string;
  deviceType: string;
  firmwareVersion: string;
  isConnected: boolean;
  connectionType: 'websocket' | 'usb' | 'serial' | 'mock';
}

/**
 * Interface for signed PDF document
 */
export interface SignedPdfDocument {
  id: string;
  originalPdf: PdfFile;
  signatures: SignatureInfo[];
  signedPdfData: string; // Base64 encoded signed PDF
  createdAt: Date;
  userId?: string;
  documentHash: string;
}

/**
 * Enum for signing workflow states
 */
export enum SigningState {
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

/**
 * Interface for signing workflow status
 */
export interface SigningWorkflowStatus {
  state: SigningState;
  message: string;
  progress: number; // 0-100
  error?: string;
}

/**
 * Interface for signature positioning on PDF
 */
export interface SignaturePosition {
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Interface for PDF rendering options
 */
export interface PdfRenderOptions {
  scale: number;
  pageNumber: number;
  viewport: {
    width: number;
    height: number;
  };
}
