import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DeviceInfo, SignatureInfo, SignaturePosition } from './pdf-signing.models';

declare var STPadServerLib: any;

/**
 * Service for handling signotec device connection and signature capture
 * Uses the signotec library API instead of direct WebSocket communication
 */
@Injectable({
  providedIn: 'root'
})
export class SignotecDeviceService {
  private readonly deviceInfo$ = new BehaviorSubject<DeviceInfo | null>(null);
  private readonly connectionStatus$ = new BehaviorSubject<boolean>(false);
  private readonly signatureData$ = new BehaviorSubject<string | null>(null);
  private readonly deviceButtonPressed$ = new BehaviorSubject<any>(null);

  private isInitialized = false;
  private padIndex = 0; // Index of the connected pad
  private mockMode = false; // Flag for mock/demo mode
  private currentSignaturePosition: SignaturePosition | null = null; // Track current signature in progress

  // Device configuration based on original demo
  private readonly deviceConfig = {
    field_name: "PDF Signature",
    custom_text: "Please sign the PDF document",
    encryption: "TRUE",
    sha256_dochash: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
    encryption_cert: "MIICqTCCAZGgAwIBAgIBATANBgkqhkiG9w0BAQUFADAYMRYwFAYDVQQKEw1EZW1vIHNpZ25vdGVjMB4XDTE1MTAwNzA5NDc1MFoXDTI1MTAwNDA5NDc1MFowGDEWMBQGA1UEChMNRGVtbyBzaWdub3RlYzCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAOFFpsZexYW28Neznn26Bp9NVCJywFFj1QYXg3DDsaSyr6ubuqXKSC4jkenIGBnom/zKPxwPDtNXuy+nyDYFXYNn87TUdh/51CCr3uk9kR9hvRIzBKwkOx0DGLdCoSGAKDOPHwx1rE0m/SOqYOQh6XFjlybw+KzDZcPvhf2Fq/IFNXHpk8m0YHMAReW8q34CYjk9ZtcIlrcYGTikQherOtYM8CaEUPDd6vdJgosGWEnDeNXDCAIWTFc5ECJm9Hh7a47eF3BG5Pjl1QfOSA8lQBV5eTjQc1n1rWCWULt143nIbN5yCFrn0D8W6+eKJV5urETxWUQ208iqgeU1bIgKSEUCAwEAATANBgkqhkiG9w0BAQUFAAOCAQEAt2ax8iwLFoOmlAOZTQcRQtjxseQAhgOTYL/vEP14rPZhF1/gkI9ZzhESdkqR8mHIIl7FnfBg9A2v9ZccC7YgRb4bCXNzv6TIEyz4EYXNkIq8EaaQpvsX4+A5jKIP0PRNZUaLJaDRcQZudd6FMyHxrHtCUTEvORzrgGtRnhBDhAMiSDmQ958t8RhET6HL8C7EnL7f8XBMMFR5sDC60iCu/HeIUkCnx/a2waZ13QvhEIeUBmTRi9gEjZEsGd1iZmgf8OapTjefZMXlbl7CJBymKPJgXFe5mD9/yEMFKNRy5Xfl3cB2gJka4wct6PSIzcQVPaCts6I0V9NfEikXy1bpSA==",
    encryption_cert_only_when_empty: "TRUE"
  };

  constructor() {
    this.loadSignotecLibrary();
  }

  /**
   * Get device information observable
   */
  getDeviceInfo(): Observable<DeviceInfo | null> {
    return this.deviceInfo$.asObservable();
  }

  /**
   * Get connection status observable
   */
  getConnectionStatus(): Observable<boolean> {
    return this.connectionStatus$.asObservable();
  }

  /**
   * Get signature data observable
   */
  getSignatureData(): Observable<string | null> {
    return this.signatureData$.asObservable();
  }

  /**
   * Get device button press events observable
   */
  getDeviceButtonEvents(): Observable<any> {
    return this.deviceButtonPressed$.asObservable();
  }

  /**
   * Enable mock mode for testing without actual signotec hardware
   */
  enableMockMode(): void {
    this.mockMode = true;
    console.log('Mock mode enabled - signotec device simulation active');
  }

  /**
   * Disable mock mode and use real hardware
   */
  disableMockMode(): void {
    this.mockMode = false;
    console.log('Mock mode disabled - real signotec hardware required');
  }

  /**
   * Connect to mock signotec device for testing
   */
  private async connectToMockDevice(): Promise<DeviceInfo> {
    console.log('Connecting to mock signotec device...');
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockDeviceInfo: DeviceInfo = {
      deviceId: 'MOCK-12345',
      deviceType: 'Signotec Sigma (Mock)',
      firmwareVersion: '1.0.0-mock',
      isConnected: true,
      connectionType: 'mock'
    };
    
    this.connectionStatus$.next(true);
    this.deviceInfo$.next(mockDeviceInfo);
    
    console.log('Mock device connected successfully:', mockDeviceInfo);
    return mockDeviceInfo;
  }

  /**
   * Capture mock signature for testing
   */
  private async captureMockSignature(position: SignaturePosition): Promise<SignatureInfo> {
    console.log('Capturing mock signature...');
    console.log('Simulating user signing on device...');
    
    // Simulate signature capture delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate a more realistic mock signature SVG
    const width = position.width || 200;
    const height = position.height || 100;
    
    const mockSignatureSvg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style>
            .signature-path { 
              stroke: #1a1a1a; 
              stroke-width: 2.5; 
              fill: none; 
              stroke-linecap: round; 
              stroke-linejoin: round; 
            }
            .signature-text { 
              font-family: 'Brush Script MT', cursive; 
              font-size: 14px; 
              fill: #2c3e50; 
            }
          </style>
        </defs>
        
        <!-- Main signature curve -->
        <path class="signature-path" d="M10,${height*0.6} Q30,${height*0.3} 60,${height*0.5} T120,${height*0.4} Q140,${height*0.2} 170,${height*0.6}"/>
        
        <!-- Secondary flourish -->
        <path class="signature-path" d="M80,${height*0.7} Q100,${height*0.8} 130,${height*0.75} Q150,${height*0.7} 160,${height*0.8}"/>
        
        <!-- Initial letter -->
        <path class="signature-path" d="M15,${height*0.3} Q25,${height*0.1} 35,${height*0.3} Q45,${height*0.5} 35,${height*0.7}"/>
        
        <!-- Signature timestamp -->
        <text x="10" y="${height-5}" class="signature-text" style="font-size: 10px; opacity: 0.6;">
          Signed ${new Date().toLocaleDateString()}
        </text>
      </svg>
    `;
    
    const mockSignatureData = `data:image/svg+xml;base64,${btoa(mockSignatureSvg)}`;
    
    const signatureInfo: SignatureInfo = {
      id: `mock-sig-${Date.now()}`,
      pageNumber: position.pageNumber,
      x: position.x,
      y: position.y,
      width: width,
      height: height,
      signatureData: mockSignatureData,
      timestamp: new Date(),
      deviceInfo: this.deviceInfo$.value!
    };
    
    this.signatureData$.next(mockSignatureData);
    console.log('Mock signature captured successfully');
    
    return signatureInfo;
  }

  /**
   * Load the signotec library
   */
  private loadSignotecLibrary(): void {
    if (typeof STPadServerLib !== 'undefined') {
      this.isInitialized = true;
      this.setupDeviceEventHandlers();
      return;
    }

    // Dynamically load the library if not already loaded
    const script = document.createElement('script');
    script.src = '/src/signotec/pdf-demo/STPadServerLib-3.4.0.js';
    script.onload = () => {
      this.isInitialized = true;
      this.setupDeviceEventHandlers();
      console.log('Signotec library loaded successfully');
    };
    script.onerror = () => {
      console.error('Failed to load Signotec library');
    };
    document.head.appendChild(script);
  }

  /**
   * Set up event handlers for device button presses (like original demo)
   */
  private setupDeviceEventHandlers(): void {
    if (typeof STPadServerLib === 'undefined') {
      console.warn('Cannot setup device handlers - STPadServerLib not available');
      return;
    }

    const STPadServerLibDefault = (window as any).STPadServerLib.STPadServerLibDefault;
    
    // Handle device confirm button press
    STPadServerLibDefault.handleConfirmSignature = () => {
      console.log('Device confirm button pressed');
      this.onDeviceConfirmPressed();
    };

    // Handle device cancel button press
    STPadServerLibDefault.handleCancelSignature = () => {
      console.log('Device cancel button pressed');
      this.onDeviceCancelPressed();
    };

    // Handle device retry button press
    STPadServerLibDefault.handleRetrySignature = () => {
      console.log('Device retry button pressed');
      this.onDeviceRetryPressed();
    };

    console.log('Device event handlers set up successfully');
  }

  /**
   * Handle device confirm button press
   */
  private async onDeviceConfirmPressed(): Promise<void> {
    try {
      console.log('Processing device confirm button press...');
      
      // Trigger the confirmSignature method
      const signatureInfo = await this.confirmSignature();
      
      // Emit event that component can listen to
      this.deviceButtonPressed$.next({ action: 'confirm', signatureInfo });
      
    } catch (error) {
      console.error('Error handling device confirm:', error);
      this.deviceButtonPressed$.next({ action: 'confirm', error: String(error) });
    }
  }

  /**
   * Handle device cancel button press  
   */
  private async onDeviceCancelPressed(): Promise<void> {
    try {
      console.log('Processing device cancel button press...');
      
      // Trigger the cancelSignature method
      await this.cancelSignature();
      
      // Emit event that component can listen to
      this.deviceButtonPressed$.next({ action: 'cancel' });
      
    } catch (error) {
      console.error('Error handling device cancel:', error);
      this.deviceButtonPressed$.next({ action: 'cancel', error: String(error) });
    }
  }

  /**
   * Handle device retry button press
   */
  private async onDeviceRetryPressed(): Promise<void> {
    try {
      console.log('Processing device retry button press...');
      
      // For retry, we'll clear the current signature and let user sign again
      if (this.currentSignaturePosition) {
        // Emit event that component can listen to for retry
        this.deviceButtonPressed$.next({ action: 'retry' });
      }
      
    } catch (error) {
      console.error('Error handling device retry:', error);
      this.deviceButtonPressed$.next({ action: 'retry', error: String(error) });
    }
  }

  /**
   * Wait for signotec library connection to be ready
   */
  private async waitForLibraryConnection(STPadServerLibCommons: any): Promise<void> {
    const maxAttempts = 50; // Try for up to 50 attempts
    const delayBetweenAttempts = 200; // 200ms between attempts = 10 seconds total
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Try to get server version as a connection test
        console.log(`Connection attempt ${attempt}/${maxAttempts}...`);
        await STPadServerLibCommons.getServerVersion();
        console.log('Connection established successfully!');
        return;
      } catch (error) {
        if (attempt === maxAttempts) {
          throw new Error(`Failed to establish connection after ${maxAttempts} attempts: ${error}`);
        }
        // Wait before next attempt
        await new Promise(resolve => setTimeout(resolve, delayBetweenAttempts));
      }
    }
  }

  /**
   * Wait for WebSocket connection to be ready
   */
  private async waitForConnectionReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      const maxWaitTime = 10000; // Increase to 10 seconds timeout
      const checkInterval = 200; // Check every 200ms
      let elapsedTime = 0;
      
      const checkConnection = () => {
        // Try to access the WebSocket directly from the library
        const ws = (window as any).webSocket;
        
        console.log(`Connection check ${elapsedTime}ms: WebSocket readyState = ${ws?.readyState}`);
        
        if (ws && ws.readyState === WebSocket.OPEN) {
          console.log('WebSocket is OPEN, connection ready!');
          resolve();
          return;
        }
        
        elapsedTime += checkInterval;
        if (elapsedTime >= maxWaitTime) {
          reject(new Error(`WebSocket connection timeout after ${maxWaitTime}ms. Final state: ${ws?.readyState}`));
          return;
        }
        
        setTimeout(checkConnection, checkInterval);
      };
      
      // Start checking immediately
      checkConnection();
    });
  }

  /**
   * Simple delay-based wait for WebSocket connection
   */
  private async waitForConnection(): Promise<void> {
    // Give the WebSocket more time to establish connection
    console.log('Using fallback delay of 3 seconds...');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  /**
   * Connect to signotec device
   */
  async connectToDevice(): Promise<DeviceInfo> {
    // Check if mock mode is enabled
    if (this.mockMode) {
      return await this.connectToMockDevice();
    }

    if (!this.isInitialized) {
      throw new Error('Signotec library not initialized. Please ensure the signotec library is loaded.');
    }

    try {
      // First, create the WebSocket connection using STPadServerLibCommons like the original demo
      const STPadServerLibCommons = (window as any).STPadServerLib.STPadServerLibCommons;
      const STPadServerLibDefault = (window as any).STPadServerLib.STPadServerLibDefault;
      
      console.log('Connecting to real signotec device...');
      
      // Create WebSocket connection with proper callbacks (like original demo)
      console.log('Creating WebSocket connection...');
      
      const connectionPromise = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 10000);
        
        STPadServerLibCommons.createConnection(
          "wss://local.signotecwebsocket.de:49494", // Use the same URL as original demo
          (evt: any) => {
            // onOpen callback
            clearTimeout(timeout);
            console.log('WebSocket opened:', evt.target.url);
            resolve();
          },
          (evt: any) => {
            // onClose callback
            console.log('WebSocket closed:', evt.target.url);
          },
          (evt: any) => {
            // onError callback
            clearTimeout(timeout);
            console.error('WebSocket error:', evt.target.url);
            reject(new Error('WebSocket connection failed'));
          }
        );
      });
      
      // Wait for connection to be established
      await connectionPromise;
      console.log('WebSocket connection established successfully');
      
      // Search for connected pads
      console.log('Searching for devices...');
      const searchForPadsParams = new STPadServerLibDefault.Params.searchForPads();
      searchForPadsParams.setPadSubset("HID"); // Search for USB pads
      
      let pads;
      try {
        pads = await STPadServerLibDefault.searchForPads(searchForPadsParams);
        console.log('Search completed successfully:', pads);
      } catch (searchError) {
        throw new Error(`Device search failed: ${searchError}`);
      }
      
      if (pads.foundPads.length === 0) {
        throw new Error('No connected signotec devices found');
      }

      // Use the first found device
      const foundPad = pads.foundPads[0];
      this.padIndex = 0;
      
      // Open the pad
      const openPadParams = new STPadServerLibDefault.Params.openPad(this.padIndex);
      const padInfo = await STPadServerLibDefault.openPad(openPadParams);
      
      // Create device info
      const deviceInfo: DeviceInfo = {
        deviceId: foundPad.serialNumber || 'UNKNOWN',
        deviceType: this.getReadableType(foundPad.type),
        firmwareVersion: foundPad.firmwareVersion || 'Unknown',
        isConnected: true,
        connectionType: 'usb'
      };
      
      this.deviceInfo$.next(deviceInfo);
      this.connectionStatus$.next(true);
      
      console.log('Device connected successfully:', deviceInfo);
      return deviceInfo;
    } catch (error) {
      this.connectionStatus$.next(false);
      console.error('Failed to connect to device:', error);
      throw new Error(`Failed to connect to device: ${error}`);
    }
  }

  /**
   * Capture signature from device
   */
  async captureSignature(position: SignaturePosition): Promise<SignatureInfo> {
    if (!this.connectionStatus$.value) {
      throw new Error('Device not connected');
    }

    // Handle mock mode
    if (this.mockMode) {
      return await this.captureMockSignature(position);
    }

    try {
      const STPadServerLibDefault = (window as any).STPadServerLib.STPadServerLibDefault;
      
      console.log('Starting signature capture on device...');
      console.log('Please sign on the signotec device screen now.');
      
      // Start signature like the original demo
      const startSignatureParams = new STPadServerLibDefault.Params.startSignature();
      startSignatureParams.setFieldName("PDF Signature");
      startSignatureParams.setCustomText("Please sign on the device screen");
      
      // Start the signature process - this will show the signing interface on the device
      await STPadServerLibDefault.startSignature(startSignatureParams);
      console.log('Signature process started - device should now show signing interface');
      
      // Store the current position for later confirmation
      this.currentSignaturePosition = position;
      
      // Return a pending signature that will be completed when user confirms
      const deviceInfo = this.deviceInfo$.value!;
      return {
        id: this.generateUniqueId(),
        pageNumber: position.pageNumber,
        x: position.x,
        y: position.y,
        width: position.width,
        height: position.height,
        signatureData: '',
        timestamp: new Date(),
        deviceInfo,
        isPending: true
      };
      
    } catch (error) {
      console.error('Error starting signature capture:', error);
      throw new Error(`Signature capture failed: ${error}`);
    }
  }

  /**
   * Confirm and complete the signature capture
   */
  async confirmSignature(): Promise<SignatureInfo> {
    if (!this.connectionStatus$.value) {
      throw new Error('Device not connected');
    }

    if (!this.currentSignaturePosition) {
      throw new Error('No signature in progress');
    }

    try {
      const STPadServerLibDefault = (window as any).STPadServerLib.STPadServerLibDefault;
      
      console.log('Confirming signature...');
      
      // Confirm signature like the original demo
      const signature = await STPadServerLibDefault.confirmSignature();
      console.log('Signature confirmed:', signature);
      
      // Check if signature is valid (like original demo)
      const sampleRate = 100; // Default sample rate
      if ((signature.countedPoints / sampleRate) <= 0.2) {
        console.warn('Signature too short, retrying...');
        await STPadServerLibDefault.retrySignature();
        throw new Error('The signature is too short. Please sign again!');
      }
      
      // Get signature image
      const getSignatureImageParams = new STPadServerLibDefault.Params.getSignatureImage();
      getSignatureImageParams.setFileType(STPadServerLibDefault.FileType.PNG);
      getSignatureImageParams.setPenWidth(5);
      const signatureImage = await STPadServerLibDefault.getSignatureImage(getSignatureImageParams);
      
      // Get signature data
      const getSignatureDataParams = new STPadServerLibDefault.Params.getSignatureData();
      const signatureData = await STPadServerLibDefault.getSignatureData(getSignatureDataParams);
      
      const deviceInfo = this.deviceInfo$.value!;
      const position = this.currentSignaturePosition;
      
      const signatureInfo: SignatureInfo = {
        id: this.generateUniqueId(),
        pageNumber: position.pageNumber,
        x: position.x,
        y: position.y,
        width: position.width,
        height: position.height,
        signatureData: signatureData.signatureData || '',
        imageData: `data:image/png;base64,${signatureImage.file}`,
        timestamp: new Date(),
        deviceInfo,
        isPending: false
      };
      
      console.log('Signature captured successfully');
      this.signatureData$.next(signatureInfo.signatureData);
      
      // Clear current position
      this.currentSignaturePosition = null;
      
      return signatureInfo;
      
    } catch (error) {
      console.error('Error confirming signature:', error);
      throw new Error(`Signature confirmation failed: ${error}`);
    }
  }

  /**
   * Cancel the current signature capture
   */
  async cancelSignature(): Promise<void> {
    if (!this.connectionStatus$.value) {
      throw new Error('Device not connected');
    }

    try {
      const STPadServerLibDefault = (window as any).STPadServerLib.STPadServerLibDefault;
      
      console.log('Cancelling signature...');
      await STPadServerLibDefault.cancelSignature();
      
      // Clear current position
      this.currentSignaturePosition = null;
      
      console.log('Signature cancelled');
      
    } catch (error) {
      console.error('Error cancelling signature:', error);
      throw new Error(`Signature cancellation failed: ${error}`);
    }
  }

  /**
   * Disconnect from device
   */
  async disconnect(): Promise<void> {
    if (this.connectionStatus$.value) {
      try {
        const STPadServerLibDefault = (window as any).STPadServerLib?.STPadServerLibDefault;
        const STPadServerLibCommons = (window as any).STPadServerLib?.STPadServerLibCommons;
        
        if (STPadServerLibDefault) {
          // Close the pad
          const closePadParams = new STPadServerLibDefault.Params.closePad(this.padIndex);
          await STPadServerLibDefault.closePad(closePadParams);
        }
        
        if (STPadServerLibCommons) {
          // Close the WebSocket connection
          await STPadServerLibCommons.closeConnection();
        }
        
        console.log('Device disconnected successfully');
      } catch (error) {
        console.error('Error disconnecting device:', error);
      }
    }
    
    this.connectionStatus$.next(false);
    this.deviceInfo$.next(null);
    this.signatureData$.next(null);
  }

  /**
   * Check if device is connected
   */
  isConnected(): boolean {
    return this.connectionStatus$.value;
  }

  /**
   * Get readable device type name
   */
  private getReadableType(padType: number): string {
    const padTypes: { [key: number]: string } = {
      1: "Sigma USB",
      2: "Sigma Serial",
      5: "Zeta USB", 
      6: "Zeta Serial",
      11: "Omega USB",
      12: "Omega Serial",
      15: "Gamma USB",
      16: "Gamma Serial",
      21: "Delta USB",
      22: "Delta Serial",
      23: "Delta IP",
      31: "Alpha USB",
      32: "Alpha Serial",
      33: "Alpha IP"
    };
    
    return padTypes[padType] || `Unknown Device (Type: ${padType})`;
  }

  /**
   * Generate unique ID
   */
  private generateUniqueId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Clean up resources
   */
  ngOnDestroy(): void {
    this.disconnect();
  }
}
