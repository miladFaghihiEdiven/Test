import { 
  BehaviorSubject, 
  Observable, 
  Subject, 
  throwError, 
  timer, 
  timeout, 
  take, 
  debounceTime, 
  distinctUntilChanged, 
  catchError, 
  shareReplay 
} from 'rxjs';

import {
  // Core interfaces
  STPadServerLib,
  STPadServerLibCommons,
  STPadServerLibApi,
  STPadServerLibDefault,
  
  // Device and connection types
  DeviceModel,
  DeviceInfo,
  ConnectionState,
  ConnectionParams,
  
  // Configuration interfaces
  SignatureConfig,
  SignoPadOptions,
  UpdateOptions,
  
  // Event interfaces
  DeviceEvent,
  DeviceEventType,
  SignatureEvent,
  SignatureEventType,
  ButtonEvent,
  ButtonEventType,
  ErrorEvent,
  
  // Data interfaces
  SignatureData,
  SignaturePoint,
  SignatureQuality,
  PadInfo,
  PadData,
  SearchPadsResult,
  OpenPadResult,
  
  // Enums
  CompressionMode,
  EncryptionMode,
  JustifyMode,
  LCDCaptureMode,
  ButtonType,
  ErrorCode,
  PadType,
  FileType,
  RsaScheme,
  TextAlignment,
  CheckboxInfo,
  
  // Constants
  Timeouts,
  
  // Type definitions
  DeviceSpecifications,
  SignoPADManagerEvent,
  SignoPADManagerEventType,
  
  // Mappings
  PadTypeToDeviceModel
} from './signopad.model';


// TypeGuards namespace for type checking utilities
namespace TypeGuards {
  /**
   * Checks if a value is a valid DeviceModel
   * @param value Value to check
   * @returns True if value is a DeviceModel
   */
  export function isDeviceModel(value: any): value is DeviceModel {
    return Object.values(DeviceModel).includes(value);
  }

  /**
   * Checks if a value is a valid ConnectionState
   * @param value Value to check
   * @returns True if value is a ConnectionState
   */
  export function isConnectionState(value: any): value is ConnectionState {
    return Object.values(ConnectionState).includes(value);
  }

  /**
   * Checks if a value is a valid ButtonType
   * @param value Value to check
   * @returns True if value is a ButtonType
   */
  export function isButtonType(value: any): value is ButtonType {
    return Object.values(ButtonType).includes(value);
  }
}

/**
 * Main SignoPAD class with Observable pattern using RxJS
 * Provides modern TypeScript interface for SignoPAD device interaction via WebSocket
 */
export class SignoPAD {
  private stpadLib: STPadServerLib | null = null;
  private isInitialized = false;
  private isConnected = false;
  private currentDeviceInfo: DeviceInfo | null = null;
  private currentConfig: SignatureConfig | null = null;
  private connectionParams: ConnectionParams;
  private currentPadIndex = 0;
  private foundPads: PadInfo[] = [];

  // Observable subjects for events
  private deviceEventSubject = new Subject<DeviceEvent>();
  private signatureEventSubject = new Subject<SignatureEvent>();
  private buttonEventSubject = new Subject<ButtonEvent>();
  private errorEventSubject = new Subject<ErrorEvent>();

  // Connection state subject
  private connectionStateSubject = new BehaviorSubject<ConnectionState>(ConnectionState.DISCONNECTED);

  /**
   * Creates a new SignoPAD instance
   * @param options Required initialization options
   * @example
   * ```typescript
   * const signoPad = new SignoPAD({
   *   deviceModel: DeviceModel.SIGMA,
   *   config: {
   *     canvasId: 'signature-canvas',
   *     displayPenWidth: 3,
   *     displayPenColor: '0,0,255',
   *     imageWidth: 400,
   *     imageHeight: 200,
   *     imagePenWidth: 2,
   *     compressionMode: CompressionMode.MEDIUM,
   *     encryptionMode: EncryptionMode.STANDARD,
   *     justifyMode: JustifyMode.CENTER
   *   },
   *   autoConnect: true
   * });
   * ```
   */
  constructor(private options: SignoPadOptions) {
    if (!options || !TypeGuards.isDeviceModel(options.deviceModel) || !options.config) {
      throw new Error('Invalid options: deviceModel and config are required');
    }

    // Set default connection parameters
    this.connectionParams = {
      url: 'wss://local.signotecwebsocket.de:49494',
      timeout: options.connectionTimeout || Timeouts.CONNECTION,
      maxRetries: options.retryAttempts || 3,
      retryDelay: 2000
    };

    // Load the external library
    this.loadSTPadServerLib()
      .then(() => {
        // Auto-connect if enabled
        if (options.autoConnect !== false) {
          this.initialize().catch(error => {
            this.emitError(error, ErrorCode.DEVICE_NOT_CONNECTED, 'Auto-initialization failed');
          });
        }
      })
      .catch(error => {
        this.emitError(error, ErrorCode.DEVICE_NOT_CONNECTED, 'Auto-connect failed');
      });
  }

  /**
   * Observable for device events (connect/disconnect/error)
   * @returns Observable stream of device events
   * @example
   * ```typescript
   * signoPad.deviceEvents$.subscribe(event => {
   *   console.log('Device event:', event.type);
   *   if (event.type === DeviceEventType.CONNECTED) {
   *     console.log('Device connected:', event.deviceInfo);
   *   }
   * });
   * ```
   */
  get deviceEvents$(): Observable<DeviceEvent> {
    return this.deviceEventSubject.asObservable();
  }

  /**
   * Observable for signature events (start/complete/clear/error)
   * @returns Observable stream of signature events
   * @example
   * ```typescript
   * signoPad.signatureEvents$.subscribe(event => {
   *   console.log('Signature event:', event.type);
   *   if (event.type === SignatureEventType.COMPLETED) {
   *     console.log('Signature captured:', event.signature);
   *   }
   * });
   * ```
   */
  get signatureEvents$(): Observable<SignatureEvent> {
    return this.signatureEventSubject.asObservable();
  }

  /**
   * Observable for button events (press/release/click)
   * @returns Observable stream of button events
   * @example
   * ```typescript
   * signoPad.buttonEvents$.subscribe(event => {
   *   console.log('Button event:', event.type, 'Button:', event.buttonType);
   * });
   * ```
   */
  get buttonEvents$(): Observable<ButtonEvent> {
    return this.buttonEventSubject.asObservable();
  }

  /**
   * Observable for error events
   * @returns Observable stream of error events
   * @example
   * ```typescript
   * signoPad.errorEvents$.subscribe(event => {
   *   console.error('SignoPAD Error:', event.error.message);
   * });
   * ```
   */
  get errorEvents$(): Observable<ErrorEvent> {
    return this.errorEventSubject.asObservable();
  }

  /**
   * Observable for connection state changes
   * @returns Observable stream of connection states
   * @example
   * ```typescript
   * signoPad.connectionState$.subscribe(state => {
   *   console.log('Connection state changed:', state);
   * });
   * ```
   */
  get connectionState$(): Observable<ConnectionState> {
    return this.connectionStateSubject.asObservable().pipe(
      distinctUntilChanged()
    );
  }

  /**
   * Gets current device information
   * @returns Current device info or null if not connected
   * @example
   * ```typescript
   * const deviceInfo = signoPad.deviceInfo;
   * if (deviceInfo) {
   *   console.log('Device model:', deviceInfo.modelName);
   *   console.log('Resolution:', deviceInfo.maxResolution);
   * }
   * ```
   */
  get deviceInfo(): DeviceInfo | null {
    return this.currentDeviceInfo;
  }

  /**
   * Gets current configuration
   * @returns Current configuration or null if not initialized
   * @example
   * ```typescript
   * const config = signoPad.config;
   * if (config) {
   *   console.log('Canvas ID:', config.canvasId);
   *   console.log('Pen width:', config.displayPenWidth);
   * }
   * ```
   */
  get config(): SignatureConfig | null {
    return this.currentConfig;
  }

  /**
   * Gets current connection state
   * @returns Current connection state
   * @example
   * ```typescript
   * if (signoPad.connectionState === ConnectionState.CONNECTED) {
   *   console.log('Device is connected');
   * }
   * ```
   */
  get connectionState(): ConnectionState {
    return this.connectionStateSubject.value;
  }

  /**
   * Initializes and connects to the SignoPAD device
   * @returns Promise resolving to device information
   * @example
   * ```typescript
   * try {
   *   const deviceInfo = await signoPad.initialize();
   *   console.log('Connected to device:', deviceInfo.modelName);
   * } catch (error) {
   *   console.error('Failed to connect:', error.message);
   * }
   * ```
   */
  async initialize(): Promise<DeviceInfo> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    try {
      // Create WebSocket connection
      await this.createConnection();

      // Search for available devices
      const searchResult = await this.searchForDevices();
      if (searchResult.foundPads.length === 0) {
        throw new Error('No SignoPAD devices found');
      }

      // Open the first available device
      this.foundPads = searchResult.foundPads;
      this.currentPadIndex = 0;
      const openResult = await this.openDevice(this.currentPadIndex);

      // Create device info from pad data
      this.currentDeviceInfo = this.createDeviceInfo(openResult.padInfo, this.foundPads[this.currentPadIndex]);
      
      // Apply configuration
      this.currentConfig = SignoPadUtils.createCompleteConfig(
        this.options.config.canvasId,
        this.options.config
      );

      this.isInitialized = true;
      this.connectionStateSubject.next(ConnectionState.CONNECTED);
      
      // Setup event handlers
      this.setupEventHandlers();

      // Emit device connected event
      this.deviceEventSubject.next({
        type: DeviceEventType.CONNECTED,
        deviceInfo: this.currentDeviceInfo,
        timestamp: Date.now()
      });

      return this.currentDeviceInfo;
    } catch (error) {
      const errorObj = new Error(`Device initialization failed: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.DEVICE_NOT_CONNECTED, 'Initialization failed');
      throw errorObj;
    }
  }

  /**
   * Updates the device configuration
   * @param updateOptions Update options with new configuration
   * @returns Promise resolving when update is complete
   * @example
   * ```typescript
   * await signoPad.updateOptions({
   *   config: {
   *     displayPenWidth: 5,
   *     displayPenColor: '255,0,0' // Red
   *   },
   *   immediate: true
   * });
   * ```
   */
  async updateOptions(updateOptions: UpdateOptions): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Device not initialized');
    }

    try {
      if (updateOptions.config) {
        // Validate new configuration
        const errors = SignoPadUtils.validateConfig(updateOptions.config);
        if (errors.length > 0) {
          throw new Error(`Configuration validation failed: ${errors.join(', ')}`);
        }

        // Merge or replace configuration
        if (updateOptions.merge !== false && this.currentConfig) {
          this.currentConfig = { ...this.currentConfig, ...updateOptions.config };
        } else {
          this.currentConfig = SignoPadUtils.createCompleteConfig(
            updateOptions.config.canvasId || this.currentConfig?.canvasId || 'signatureCanvas',
            updateOptions.config
          );
        }
      }

      if (updateOptions.deviceModel && updateOptions.deviceModel !== this.options.deviceModel) {
        this.options.deviceModel = updateOptions.deviceModel;
        
        // Reconnect with new device model if immediate flag is set
        if (updateOptions.immediate !== false) {
          await this.reconnectWithNewModel();
        }
      }
    } catch (error) {
      this.emitError(error as Error, ErrorCode.INVALID_PARAMETERS, 'Configuration update failed');
      throw error;
    }
  }

  /**
   * Starts signature capture
   * @param captureTimeout Optional timeout in milliseconds
   * @returns Observable that emits when signature is captured
   * @example
   * ```typescript
   * signoPad.captureSignature(30000).subscribe({
   *   next: (signature) => {
   *     console.log('Signature captured:', signature.data);
   *     console.log('Image data:', signature.image);
   *   },
   *   error: (error) => {
   *     console.error('Signature capture failed:', error.message);
   *   }
   * });
   * ```
   */
  captureSignature(captureTimeout?: number): Observable<SignatureData> {
    if (!this.isInitialized || !this.stpadLib) {
      return throwError(() => new Error('Device not initialized'));
    }

    return new Observable<SignatureData>((subscriber: any) => {
      const timeoutMs = captureTimeout || this.currentConfig?.captureTimeout || Timeouts.SIGNATURE_CAPTURE;
      
      // Start signature capture
      this.startSignatureCapture()
        .then(() => {
          // Emit start event
          this.signatureEventSubject.next({
            type: SignatureEventType.STARTED,
            timestamp: Date.now()
          });

          // Monitor for signature completion
          const monitoringSubscription = this.monitorSignatureCapture()
            .pipe(
              timeout(timeoutMs),
              take(1),
              catchError((error: any) => {
                this.emitError(error, ErrorCode.TIMEOUT, 'Signature capture timeout');
                return throwError(() => error);
              })
            )
            .subscribe({
              next: (signature: any) => {
                this.signatureEventSubject.next({
                  type: SignatureEventType.COMPLETED,
                  signature,
                  timestamp: Date.now()
                });
                subscriber.next(signature);
                subscriber.complete();
              },
              error: (error: any) => {
                this.signatureEventSubject.next({
                  type: SignatureEventType.ERROR,
                  error: {
                    message: error.message,
                    code: ErrorCode.SIGNATURE_CORRUPTED
                  },
                  timestamp: Date.now()
                });
                subscriber.error(error);
              }
            });

          // Cleanup on unsubscribe
          return () => {
            monitoringSubscription.unsubscribe();
          };
        })
        .catch(error => {
          subscriber.error(error);
        });
    }).pipe(
      shareReplay(1)
    );
  }

  /**
   * Clears the current signature
   * @returns Promise resolving when signature is cleared
   * @example
   * ```typescript
   * try {
   *   await signoPad.clearSignature();
   *   console.log('Signature cleared');
   * } catch (error) {
   *   console.error('Failed to clear signature:', error.message);
   * }
   * ```
   */
  async clearSignature(): Promise<void> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      await this.stpadLib.STPadServerLibDefault.cancelSignature();
      
      this.signatureEventSubject.next({
        type: SignatureEventType.CLEARED,
        timestamp: Date.now()
      });
    } catch (error) {
      const errorObj = new Error(`Failed to clear signature: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Clear signature failed');
      throw errorObj;
    }
  }

  /**
   * Disconnects from the device
   * @returns Promise resolving when device is disconnected
   * @example
   * ```typescript
   * try {
   *   await signoPad.disconnect();
   *   console.log('Device disconnected');
   * } catch (error) {
   *   console.error('Failed to disconnect:', error.message);
   * }
   * ```
   */
  async disconnect(): Promise<void> {
    try {
      if (this.stpadLib && this.isInitialized) {
        // Close the pad connection
        const closeParams = new this.stpadLib.STPadServerLibDefault.Params.closePad(this.currentPadIndex);
        await this.stpadLib.STPadServerLibDefault.closePad(closeParams);
        
        // Destroy WebSocket connection
        this.stpadLib.STPadServerLibCommons.destroyConnection();
      }
      
      this.isInitialized = false;
      this.isConnected = false;
      this.currentDeviceInfo = null;
      this.connectionStateSubject.next(ConnectionState.DISCONNECTED);
      
      this.deviceEventSubject.next({
        type: DeviceEventType.DISCONNECTED,
        timestamp: Date.now()
      });
    } catch (error) {
      const errorObj = new Error(`Failed to disconnect device: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Disconnect failed');
      throw errorObj;
    }
  }

  /**
   * Tests the device connection
   * @returns Promise resolving to connection status
   * @example
   * ```typescript
   * const isConnected = await signoPad.testConnection();
   * console.log('Device connected:', isConnected);
   * ```
   */
  async testConnection(): Promise<boolean> {
    if (!this.isInitialized || !this.stpadLib) {
      return false;
    }

    try {
      // Try to get server version as a connection test
      await this.stpadLib.STPadServerLibCommons.getServerVersion();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Gets the current device information
   * @returns Device information or null if not connected
   * @example
   * ```typescript
   * const deviceInfo = signoPad.getDeviceInformation();
   * if (deviceInfo) {
   *   console.log('Device:', deviceInfo.modelName);
   *   console.log('Buttons:', deviceInfo.buttonCount);
   * }
   * ```
   */
  getDeviceInformation(): DeviceInfo | null {
    return this.currentDeviceInfo;
  }

  /**
   * Gets device capabilities
   * @returns Device capabilities or null if not connected
   * @example
   * ```typescript
   * const capabilities = signoPad.getDeviceCapabilities();
   * if (capabilities) {
   *   console.log('Has backlight:', capabilities.hasBacklight);
   *   console.log('Max resolution:', capabilities.maxResolution);
   * }
   * ```
   */
  getDeviceCapabilities(): any {
    if (!this.currentDeviceInfo) {
      return null;
    }

    return SignoPadUtils.getDeviceSpecs(this.currentDeviceInfo.model);
  }

  /**
   * Searches for available SignoPAD devices
   * @returns Promise resolving to search results
   * @example
   * ```typescript
   * const searchResult = await signoPad.searchDevices();
   * console.log('Found devices:', searchResult.foundPads.length);
   * searchResult.foundPads.forEach(pad => {
   *   console.log(`Device ${pad.index}: Type ${pad.type}, Serial: ${pad.serialNumber}`);
   * });
   * ```
   */
  async searchDevices(): Promise<SearchPadsResult> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    try {
      const searchParams = new this.stpadLib.STPadServerLibDefault.Params.searchForPads();
      const result = await this.stpadLib.STPadServerLibDefault.searchForPads(searchParams);
      
      this.foundPads = result.foundPads;
      return result;
    } catch (error) {
      const errorObj = new Error(`Device search failed: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.DEVICE_NOT_CONNECTED, 'Device search failed');
      throw errorObj;
    }
  }

  /**
   * Gets signature data from the last captured signature
   * @param rsaScheme Optional RSA scheme for encryption
   * @returns Promise resolving to signature data
   * @example
   * ```typescript
   * const signatureData = await signoPad.getSignatureData(RsaScheme.PSS);
   * console.log('Signature data:', signatureData.signData);
   * if (signatureData.rsaSignature) {
   *   console.log('RSA signature:', signatureData.rsaSignature);
   * }
   * ```
   */
  async getSignatureData(rsaScheme?: RsaScheme): Promise<{
    command: string;
    returnCode: number;
    signData: string;
    certId?: string;
    rsaSignature?: string;
  }> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      const params = new this.stpadLib.STPadServerLibDefault.Params.getSignatureData();
      if (rsaScheme) {
        params.setRsaScheme(rsaScheme);
      }
      
      return await this.stpadLib.STPadServerLibDefault.getSignatureData(params);
    } catch (error) {
      const errorObj = new Error(`Failed to get signature data: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Get signature data failed');
      throw errorObj;
    }
  }

  /**
   * Gets signature image from the last captured signature
   * @param fileType Image file format
   * @param penWidth Pen width for the image
   * @returns Promise resolving to image data
   * @example
   * ```typescript
   * const imageData = await signoPad.getSignatureImage(FileType.PNG, 3);
   * console.log('Image data (base64):', imageData.file);
   * 
   * // Use in HTML img element
   * const imgElement = document.createElement('img');
   * imgElement.src = `data:image/png;base64,${imageData.file}`;
   * ```
   */
  async getSignatureImage(fileType: FileType, penWidth: number): Promise<{
    command: string;
    returnCode: number;
    file: string;
  }> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      const params = new this.stpadLib.STPadServerLibDefault.Params.getSignatureImage();
      params.setFileType(fileType);
      params.setPenWidth(penWidth);
      
      return await this.stpadLib.STPadServerLibDefault.getSignatureImage(params);
    } catch (error) {
      const errorObj = new Error(`Failed to get signature image: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Get signature image failed');
      throw errorObj;
    }
  }

  /**
   * Display text on the device screen in a specified rectangle
   * @param left Left position
   * @param top Top position  
   * @param width Width of text area
   * @param height Height of text area
   * @param text Text to display
   * @param alignment Text alignment
   * @example
   * ```typescript
   * await signoPad.setTextInRect(10, 10, 200, 50, 'Please sign here', TextAlignment.CENTER);
   * ```
   */
  async setTextInRect(
    left: number, 
    top: number, 
    width: number, 
    height: number, 
    text: string, 
    alignment: TextAlignment = TextAlignment.LEFT
  ): Promise<void> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      // Use the correct API structure based on the model definition
      const result = await this.stpadLib.STPadServerLibApi.Display.setTextInRect({
        left, top, width, height, alignment, text, rotationAngle: 0
      });
      
      this.addLog('info', `Text displayed: "${text}" at (${left},${top}) ${width}x${height}`);
    } catch (error) {
      const errorObj = new Error(`Failed to set text: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Set text failed');
      throw errorObj;
    }
  }

  /**
   * Clear the device display
   * @example
   * ```typescript
   * await signoPad.clearDisplay();
   * ```
   */
  async clearDisplay(): Promise<void> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      // Use the erase method to clear the full display
      await this.stpadLib.STPadServerLibApi.Display.erase();
      this.addLog('info', 'Display cleared');
    } catch (error) {
      const errorObj = new Error(`Failed to clear display: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Clear display failed');
      throw errorObj;
    }
  }

  /**
   * Show a page with multiple text fields and buttons
   * @param pageData Page configuration data
   * @example
   * ```typescript
   * await signoPad.showPage({
   *   fields: [
   *     { left: 10, top: 10, width: 200, height: 30, text: 'Sign here:' },
   *     { left: 10, top: 50, width: 200, height: 60, text: '' } // Signature area
   *   ]
   * });
   * ```
   */
  async showPage(pageData: { fields: Array<{ left: number, top: number, width: number, height: number, text: string }> }): Promise<void> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      // First clear the display
      await this.clearDisplay();
      
      // Add each text field
      for (const field of pageData.fields) {
        if (field.text.trim()) {
          await this.setTextInRect(
            field.left, 
            field.top, 
            field.width, 
            field.height, 
            field.text, 
            TextAlignment.LEFT
          );
        }
      }
      
      this.addLog('info', `Page displayed with ${pageData.fields.length} fields`);
    } catch (error) {
      const errorObj = new Error(`Failed to show page: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Show page failed');
      throw errorObj;
    }
  }

  /**
   * Control device backlight
   * @param enabled Whether backlight should be enabled
   * @param brightness Brightness level (0-255)
   * @example
   * ```typescript
   * await signoPad.setBacklight(true, 200);
   * ```
   */
  async setBacklight(enabled: boolean, brightness: number = 255): Promise<void> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      // Check if device supports backlight
      const specs = SignoPadUtils.getDeviceSpecs(this.options.deviceModel);
      if (!specs?.hasBacklight) {
        throw new Error('Device does not support backlight control');
      }
      
      // Note: Actual backlight API method needs to be implemented when available
      this.addLog('info', `Backlight ${enabled ? 'enabled' : 'disabled'} with brightness ${brightness}`);
      this.addLog('warn', 'Backlight control method needs proper API implementation');
    } catch (error) {
      const errorObj = new Error(`Failed to set backlight: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Set backlight failed');
      throw errorObj;
    }
  }

  /**
   * Show a dialog with checkboxes for user selection
   * @param options Checkbox options
   * @returns Promise resolving to user selections
   */
  async showCheckboxDialog(options: CheckboxInfo[]): Promise<CheckboxInfo[]> {
    if (!this.isInitialized || !this.stpadLib) {
      throw new Error('Device not initialized');
    }

    try {
      // Clear display first
      await this.clearDisplay();
      
      // Display checkbox options
      let yPos = 20;
      for (let i = 0; i < options.length; i++) {
        const option = options[i];
        const checkboxText = `${option.checked ? '[X]' : '[ ]'} ${option.text}`;
        await this.setTextInRect(20, yPos, 280, 25, checkboxText, TextAlignment.LEFT);
        yPos += 30;
      }
      
      // Add instruction text
      await this.setTextInRect(20, yPos + 10, 280, 25, 'Press buttons to toggle, confirm when done', TextAlignment.CENTER);
      
      this.addLog('info', `Checkbox dialog displayed with ${options.length} options`);
      return options; // Return the current state for now
    } catch (error) {
      const errorObj = new Error(`Failed to show checkbox dialog: ${(error as Error).message}`);
      this.emitError(errorObj, ErrorCode.COMMUNICATION_ERROR, 'Show checkbox dialog failed');
      throw errorObj;
    }
  }

  /**
   * Add logging helper for internal use
   * @private
   */
  private addLog(level: 'info' | 'warn' | 'error', message: string, data?: any): void {
    // This method would be used internally for consistent logging
    // Implementation depends on how logging is set up in the application
    console.log(`[SignoPAD ${level.toUpperCase()}] ${message}`, data || '');
  }

  /**
   * Loads the external STPadServerLib library
   * @private
   */
  private async loadSTPadServerLib(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if library is already loaded
      if ((window as any).STPadServerLib) {
        this.stpadLib = (window as any).STPadServerLib;
        resolve();
        return;
      }

      // Load the external library script
      const script = document.createElement('script');
      script.src = 'assets/STPadServerLib-3.4.0.js'; // Adjust path as needed
      script.onload = () => {
        if ((window as any).STPadServerLib) {
          this.stpadLib = (window as any).STPadServerLib;
          resolve();
        } else {
          reject(new Error('STPadServerLib not found in global scope'));
        }
      };
      script.onerror = () => {
        reject(new Error('Failed to load STPadServerLib script'));
      };
      
      document.head.appendChild(script);
    });
  }

  /**
   * Creates WebSocket connection to SignoPAD server
   * @private
   */
  private async createConnection(): Promise<void> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, this.connectionParams.timeout);

      const onOpen = (event: Event) => {
        clearTimeout(timeout);
        this.isConnected = true;
        resolve();
      };

      const onClose = (event: CloseEvent) => {
        this.isConnected = false;
        this.connectionStateSubject.next(ConnectionState.DISCONNECTED);
        this.deviceEventSubject.next({
          type: DeviceEventType.DISCONNECTED,
          timestamp: Date.now()
        });
      };

      const onError = (event: Event) => {
        clearTimeout(timeout);
        this.isConnected = false;
        reject(new Error('WebSocket connection error'));
      };

      try {
        if (!this.stpadLib) {
          throw new Error('STPadServerLib not loaded');
        }
        
        this.stpadLib.STPadServerLibCommons.createConnection(
          this.connectionParams.url,
          onOpen,
          onClose,
          onError
        );
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
  }

  /**
   * Searches for available devices
   * @private
   */
  private async searchForDevices(): Promise<SearchPadsResult> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    const searchParams = new this.stpadLib.STPadServerLibDefault.Params.searchForPads();
    return await this.stpadLib.STPadServerLibDefault.searchForPads(searchParams);
  }

  /**
   * Opens a device connection
   * @private
   */
  private async openDevice(index: number): Promise<OpenPadResult> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    const openParams = new this.stpadLib.STPadServerLibDefault.Params.openPad(index);
    return await this.stpadLib.STPadServerLibDefault.openPad(openParams);
  }

  /**
   * Creates device info from pad data
   * @private
   */
  private createDeviceInfo(padData: PadData, padInfo: PadInfo): DeviceInfo {
    // Map pad type to device model using the lookup table
    const model = PadTypeToDeviceModel[padInfo.type as PadType] || DeviceModel.ADVANCED;
    
    // Get user-friendly model name
    let modelName = 'SignoPAD Device';
    switch (model) {
      case DeviceModel.SIGMA:
        modelName = 'SignoPAD Sigma';
        break;
      case DeviceModel.OMEGA:
        modelName = 'SignoPAD Omega';
        break;
      case DeviceModel.LCD:
        modelName = 'SignoPAD LCD';
        break;
      case DeviceModel.ADVANCED:
        modelName = 'SignoPAD Advanced';
        break;
    }

    // Get device specifications
    const specs = SignoPadUtils.getDeviceSpecs(model);
    
    return {
      model,
      deviceId: padInfo.serialNumber || `device_${padInfo.index}`,
      modelName,
      buttonCount: specs?.buttonCount || 2,
      maxResolution: [padData.displayWidth, padData.displayHeight] as [number, number],
      hasBacklight: specs?.hasBacklight || false,
      hasLCDDisplay: specs?.hasLCDDisplay || false,
      connectionState: ConnectionState.CONNECTED,
      capabilities: specs as any || undefined
    };
  }

  /**
   * Sets up event handlers for the library
   * @private
   */
  private setupEventHandlers(): void {
    if (!this.stpadLib) return;

    let isDrawing = false;
    let lastPoint: { x: number, y: number } | null = null;

    // Set up signature point handler for continuous drawing
    this.stpadLib.STPadServerLibCommons.handleNextSignaturePoint = (x: number, y: number, pressure: number) => {
      // Handle continuous drawing logic
      if (pressure > 0) {
        if (!isDrawing) {
          // Start new stroke
          isDrawing = true;
          lastPoint = { x, y };
          this.addLog('info', `New stroke started at (${x}, ${y})`);
        } else {
          // Continue stroke
          if (lastPoint) {
            this.addLog('info', `Stroke continues from (${lastPoint.x}, ${lastPoint.y}) to (${x}, ${y})`);
          }
          lastPoint = { x, y };
        }
      } else {
        // Pen lifted - end stroke
        if (isDrawing) {
          isDrawing = false;
          lastPoint = null;
          this.addLog('info', 'Stroke ended');
        }
      }
    };

    // Set up disconnect handler
    this.stpadLib.STPadServerLibCommons.handleDisconnect = (padIndex: number) => {
      this.isConnected = false;
      this.connectionStateSubject.next(ConnectionState.DISCONNECTED);
      this.deviceEventSubject.next({
        type: DeviceEventType.DISCONNECTED,
        timestamp: Date.now()
      });
    };

    // Set up button event handlers
    if (this.stpadLib.STPadServerLibApi?.Sensor) {
      this.stpadLib.STPadServerLibApi.Sensor.handleHotSpotPressed = (button: number) => {
        this.buttonEventSubject.next({
          type: ButtonEventType.PRESSED,
          buttonType: this.mapButtonNumber(button),
          buttonIndex: button,
          timestamp: Date.now()
        });
        this.addLog('info', `Button pressed: ${button}`);
      };

      this.stpadLib.STPadServerLibApi.Sensor.handleDisplayScrollPosChanged = (xPos: number, yPos: number) => {
        this.addLog('info', `Display scroll position changed: (${xPos}, ${yPos})`);
      };
    }

    // Set up default event handlers
    this.stpadLib.STPadServerLibDefault.handleConfirmSignature = () => {
      this.signatureEventSubject.next({
        type: SignatureEventType.COMPLETED,
        timestamp: Date.now()
      });
      this.addLog('info', 'Signature confirmed');
    };

    this.stpadLib.STPadServerLibDefault.handleCancelSignature = () => {
      this.signatureEventSubject.next({
        type: SignatureEventType.CLEARED,
        timestamp: Date.now()
      });
      this.addLog('info', 'Signature canceled');
    };

    this.stpadLib.STPadServerLibDefault.handleRetrySignature = () => {
      this.signatureEventSubject.next({
        type: SignatureEventType.STARTED,
        timestamp: Date.now()
      });
      this.addLog('info', 'Signature retry requested');
    };

    // Set up error handler if available
    try {
      (this.stpadLib.STPadServerLibDefault as any).handleError = (error_context: string, return_code: number, error_description: string) => {
        const error = new Error(`${error_description} (Code: ${return_code})`);
        this.emitError(error, ErrorCode.COMMUNICATION_ERROR, error_context);
        this.addLog('error', `API Error in ${error_context}: ${error_description} (${return_code})`);
      };
    } catch (e) {
      // Error handler not available in this version
      this.addLog('warn', 'Error handler not available in SignoPAD API');
    }
  }

  /**
   * Maps button numbers to ButtonType enum
   * @private
   */
  private mapButtonNumber(buttonNumber: number): ButtonType {
    // Map button numbers based on SignoPAD button layout
    switch (buttonNumber) {
      case 1: return ButtonType.CLEAR;
      case 2: return ButtonType.OK;
      case 3: return ButtonType.CUSTOM_1;
      case 4: return ButtonType.CUSTOM_2;
      default: return ButtonType.PEN;
    }
  }

  /**
   * Starts signature capture
   * @private
   */
  private async startSignatureCapture(): Promise<void> {
    if (!this.stpadLib) {
      throw new Error('STPadServerLib not loaded');
    }

    const startParams = new this.stpadLib.STPadServerLibDefault.Params.startSignature();
    startParams.setFieldName('Signature');
    startParams.setCustomText('Please sign here');
    
    await this.stpadLib.STPadServerLibDefault.startSignature(startParams);
  }

  /**
   * Monitors signature capture completion
   * @private
   */
  private monitorSignatureCapture(): Observable<SignatureData> {
    return new Observable<SignatureData>((subscriber: any) => {
      if (!this.stpadLib) {
        subscriber.error(new Error('STPadServerLib not loaded'));
        return;
      }

      const checkInterval = setInterval(async () => {
        try {
          // Check if signature is available
          const signatureData = await this.stpadLib!.STPadServerLibDefault.getSignatureData();
          
          if (signatureData.signData && signatureData.signData.length > 0) {
            clearInterval(checkInterval);
            
            // Get signature image if available
            let imageData = '';
            try {
              const imageResult = await this.stpadLib!.STPadServerLibDefault.getSignatureImage(
                new this.stpadLib!.STPadServerLibDefault.Params.getSignatureImage()
              );
              imageData = imageResult.file;
            } catch (e) {
              // Image not available, continue without it
            }

            const signature: SignatureData = {
              data: signatureData.signData,
              image: imageData || undefined,
              timestamp: new Date().toISOString(),
              deviceId: this.currentDeviceInfo!.deviceId,
              deviceModel: this.currentDeviceInfo!.model,
              quality: {
                pointCount: signatureData.signData.length,
                duration: 0 // Would need timing tracking for accuracy
              }
            };

            subscriber.next(signature);
            subscriber.complete();
          }
        } catch (error) {
          // Continue checking, signature might not be ready yet
        }
      }, Timeouts.SIGNATURE_MONITORING);

      // Cleanup on unsubscribe
      return () => {
        clearInterval(checkInterval);
      };
    });
  }

  /**
   * Reconnects with a new device model
   * @private
   */
  private async reconnectWithNewModel(): Promise<void> {
    await this.disconnect();
    await this.initialize();
  }

  /**
   * Emits an error event
   * @private
   */
  private emitError(error: Error, errorCode: ErrorCode, context?: string): void {
    const errorEvent: ErrorEvent = {
      error,
      errorCode,
      context,
      timestamp: Date.now()
    };

    this.errorEventSubject.next(errorEvent);

    if (this.options.debug) {
      console.error(`SignoPAD Error [${context}]:`, error);
    }
  }

  /**
   * Disposes of the SignoPAD instance and cleans up resources
   * @example
   * ```typescript
   * // Clean up when done
   * signoPad.dispose();
   * ```
   */
  dispose(): void {
    this.disconnect().catch(() => {
      // Ignore errors during disposal
    });

    // Complete all subjects
    this.deviceEventSubject.complete();
    this.signatureEventSubject.complete();
    this.buttonEventSubject.complete();
    this.errorEventSubject.complete();
    this.connectionStateSubject.complete();
  }
}

/**
 * Utility class for SignoPAD operations and validations
 * Provides static methods for common SignoPAD tasks
 */
export class SignoPadUtils {
  /**
   * Creates a complete signature configuration with default values
   * @param canvasId Canvas element ID for display
   * @param partialConfig Partial configuration to merge with defaults
   * @returns Complete signature configuration
   * @example
   * ```typescript
   * const config = SignoPadUtils.createCompleteConfig('myCanvas', {
   *   displayPenWidth: 5,
   *   displayPenColor: '255,0,0'
   * });
   * ```
   */
  static createCompleteConfig(canvasId: string, partialConfig: Partial<SignatureConfig> = {}): SignatureConfig {
    const defaults: SignatureConfig = {
      canvasId,
      displayPenWidth: 3,
      displayPenColor: '0,0,255',
      imageWidth: 400,
      imageHeight: 200,
      imagePenWidth: 2,
      compressionMode: CompressionMode.MEDIUM,
      encryptionMode: EncryptionMode.STANDARD,
      justifyMode: JustifyMode.CENTER,
      captureTimeout: Timeouts.SIGNATURE_CAPTURE,
      enableBacklight: true,
      backlightBrightness: 50,
      lcdCaptureMode: LCDCaptureMode.STANDARD,
      communicationMode: 'SERIAL' as any // Use string literal instead of enum
    };

    return { ...defaults, ...partialConfig };
  }

  /**
   * Validates a signature configuration
   * @param config Configuration to validate
   * @returns Array of validation error messages
   * @example
   * ```typescript
   * const errors = SignoPadUtils.validateConfig(config);
   * if (errors.length > 0) {
   *   console.error('Configuration errors:', errors);
   * }
   * ```
   */
  static validateConfig(config: Partial<SignatureConfig>): string[] {
    const errors: string[] = [];

    if (config.displayPenWidth && (config.displayPenWidth < 1 || config.displayPenWidth > 10)) {
      errors.push('Display pen width must be between 1 and 10');
    }

    if (config.imagePenWidth && (config.imagePenWidth < 1 || config.imagePenWidth > 10)) {
      errors.push('Image pen width must be between 1 and 10');
    }

    if (config.imageWidth && (config.imageWidth < 100 || config.imageWidth > 2000)) {
      errors.push('Image width must be between 100 and 2000 pixels');
    }

    if (config.imageHeight && (config.imageHeight < 50 || config.imageHeight > 1000)) {
      errors.push('Image height must be between 50 and 1000 pixels');
    }

    if (config.backlightBrightness && (config.backlightBrightness < 0 || config.backlightBrightness > 100)) {
      errors.push('Backlight brightness must be between 0 and 100');
    }

    if (config.displayPenColor) {
      const colorRegex = /^\d{1,3},\d{1,3},\d{1,3}$/;
      if (!colorRegex.test(config.displayPenColor)) {
        errors.push('Display pen color must be in format "R,G,B" (e.g., "255,0,0")');
      } else {
        const [r, g, b] = config.displayPenColor.split(',').map(Number);
        if (r > 255 || g > 255 || b > 255) {
          errors.push('Display pen color values must be between 0 and 255');
        }
      }
    }

    return errors;
  }

  /**
   * Gets device specifications for a given model
   * @param model Device model
   * @returns Device specifications or null if not found
   * @example
   * ```typescript
   * const specs = SignoPadUtils.getDeviceSpecs(DeviceModel.SIGMA);
   * if (specs) {
   *   console.log('Max resolution:', specs.maxResolution);
   *   console.log('Has backlight:', specs.hasBacklight);
   * }
   * ```
   */
  static getDeviceSpecs(model: DeviceModel): DeviceSpecifications | null {
    const specs: Record<DeviceModel, DeviceSpecifications> = {
      [DeviceModel.SIGMA]: {
        maxResolution: [320, 160],
        buttonCount: 2,
        hasBacklight: false,
        hasLCDDisplay: false,
        supportsPressure: false,
        supportsTilt: false,
        maxPenWidth: 10,
        minPenWidth: 1,
        compressionModes: [CompressionMode.NONE, CompressionMode.LOW, CompressionMode.MEDIUM],
        encryptionModes: [EncryptionMode.NONE, EncryptionMode.BASIC, EncryptionMode.STANDARD],
        imageFormats: ['bmp', 'png'],
        supportedModes: ['SERIAL', 'USB']
      },
      [DeviceModel.OMEGA]: {
        maxResolution: [320, 160],
        buttonCount: 3,
        hasBacklight: true,
        hasLCDDisplay: false,
        supportsPressure: true,
        supportsTilt: false,
        maxPenWidth: 15,
        minPenWidth: 1,
        compressionModes: [CompressionMode.NONE, CompressionMode.LOW, CompressionMode.MEDIUM, CompressionMode.HIGH],
        encryptionModes: [EncryptionMode.NONE, EncryptionMode.BASIC, EncryptionMode.STANDARD, EncryptionMode.HIGH],
        imageFormats: ['bmp', 'png', 'jpg'],
        supportedModes: ['SERIAL', 'USB']
      },
      [DeviceModel.LCD]: {
        maxResolution: [480, 272],
        buttonCount: 4,
        hasBacklight: true,
        hasLCDDisplay: true,
        supportsPressure: true,
        supportsTilt: true,
        maxPenWidth: 20,
        minPenWidth: 1,
        compressionModes: [CompressionMode.NONE, CompressionMode.LOW, CompressionMode.MEDIUM, CompressionMode.HIGH, CompressionMode.MAXIMUM],
        encryptionModes: [EncryptionMode.NONE, EncryptionMode.BASIC, EncryptionMode.STANDARD, EncryptionMode.HIGH],
        imageFormats: ['bmp', 'png', 'jpg', 'svg'],
        supportedModes: ['SERIAL', 'USB', 'ETHERNET']
      },
      [DeviceModel.ADVANCED]: {
        maxResolution: [800, 600],
        buttonCount: 6,
        hasBacklight: true,
        hasLCDDisplay: true,
        supportsPressure: true,
        supportsTilt: true,
        maxPenWidth: 25,
        minPenWidth: 1,
        compressionModes: [CompressionMode.NONE, CompressionMode.LOW, CompressionMode.MEDIUM, CompressionMode.HIGH, CompressionMode.MAXIMUM],
        encryptionModes: [EncryptionMode.NONE, EncryptionMode.BASIC, EncryptionMode.STANDARD, EncryptionMode.HIGH],
        imageFormats: ['bmp', 'png', 'jpg', 'svg', 'pdf'],
        supportedModes: ['SERIAL', 'USB', 'ETHERNET']
      }
    };

    return specs[model] || null;
  }

  /**
   * Converts a signature string to coordinate points
   * @param signatureString Raw signature string from device
   * @returns Array of coordinate points
   * @example
   * ```typescript
   * const points = SignoPadUtils.parseSignatureData(signatureData);
   * points.forEach(point => {
   *   console.log(`Point: (${point.x}, ${point.y}) pressure: ${point.pressure}`);
   * });
   * ```
   */
  static parseSignatureData(signatureString: string): SignaturePoint[] {
    const points: SignaturePoint[] = [];
    
    if (!signatureString || signatureString.length === 0) {
      return points;
    }

    try {
      // Parse the signature string format used by SignoPAD
      // This is a simplified parser - actual format may vary
      const pointStrings = signatureString.split(';');
      
      for (const pointString of pointStrings) {
        if (pointString.trim()) {
          const coords = pointString.split(',');
          if (coords.length >= 2) {
            const x = parseInt(coords[0], 10);
            const y = parseInt(coords[1], 10);
            const pressure = coords.length > 2 ? parseInt(coords[2], 10) : 512;
            
            if (!isNaN(x) && !isNaN(y)) {
              points.push({ x, y, pressure });
            }
          }
        }
      }
    } catch (error) {
      console.warn('Failed to parse signature data:', error);
    }

    return points;
  }

  /**
   * Calculates signature quality metrics
   * @param points Array of signature points
   * @returns Quality metrics object
   * @example
   * ```typescript
   * const quality = SignoPadUtils.calculateSignatureQuality(points);
   * console.log('Smoothness:', quality.smoothness);
   * console.log('Coverage:', quality.coverage);
   * ```
   */
  static calculateSignatureQuality(points: SignaturePoint[]): SignatureQuality {
    if (points.length === 0) {
      return {
        pointCount: 0,
        duration: 0,
        smoothness: 0,
        coverage: 0
      };
    }

    // Calculate basic metrics
    const pointCount = points.length;
    
    // Calculate smoothness based on pressure variation
    let pressureVariation = 0;
    if (points.length > 1) {
      for (let i = 1; i < points.length; i++) {
        pressureVariation += Math.abs(points[i].pressure - points[i - 1].pressure);
      }
      pressureVariation /= points.length - 1;
    }
    
    // Smoothness is inversely related to pressure variation (0-100 scale)
    const smoothness = Math.max(0, 100 - (pressureVariation / 10));
    
    // Calculate coverage based on bounding box area
    let minX = points[0].x, maxX = points[0].x;
    let minY = points[0].y, maxY = points[0].y;
    
    for (const point of points) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }
    
    const width = maxX - minX;
    const height = maxY - minY;
    const coverage = Math.min(100, (width * height) / 10000 * 100); // Normalized to 0-100
    
    return {
      pointCount,
      duration: 0, // Would need timing data
      smoothness,
      coverage
    };
  }

  /**
   * Formats error messages for display
   * @param error Error object
   * @param context Optional context information
   * @returns Formatted error message
   * @example
   * ```typescript
   * const message = SignoPadUtils.formatErrorMessage(error, 'Device connection');
   * console.error(message);
   * ```
   */
  static formatErrorMessage(error: Error, context?: string): string {
    const baseMessage = error.message || 'Unknown error occurred';
    return context ? `${context}: ${baseMessage}` : baseMessage;
  }

  /**
   * Checks if a device model is supported
   * @param model Device model to check
   * @returns True if supported, false otherwise
   * @example
   * ```typescript
   * if (SignoPadUtils.isDeviceModelSupported(DeviceModel.SIGMA)) {
   *   console.log('Sigma model is supported');
   * }
   * ```
   */
  static isDeviceModelSupported(model: DeviceModel): boolean {
    return Object.values(DeviceModel).includes(model);
  }
}

/**
 * Manager class for handling multiple SignoPAD devices
 * Provides centralized management and event coordination
 */
export class SignoPADManager {
  private devices: Map<string, SignoPAD> = new Map();
  private managerEventSubject = new Subject<SignoPADManagerEvent>();

  /**
   * Observable for manager events
   * @returns Observable stream of manager events
   * @example
   * ```typescript
   * manager.events$.subscribe(event => {
   *   console.log('Manager event:', event.type);
   * });
   * ```
   */
  get events$(): Observable<SignoPADManagerEvent> {
    return this.managerEventSubject.asObservable();
  }

  /**
   * Gets all registered devices
   * @returns Array of device IDs
   * @example
   * ```typescript
   * const deviceIds = manager.getDeviceIds();
   * console.log('Registered devices:', deviceIds);
   * ```
   */
  getDeviceIds(): string[] {
    return Array.from(this.devices.keys());
  }

  /**
   * Registers a new SignoPAD device
   * @param deviceId Unique identifier for the device
   * @param options Device configuration options
   * @returns The registered SignoPAD instance
   * @example
   * ```typescript
   * const device = manager.registerDevice('pad1', {
   *   deviceModel: DeviceModel.SIGMA,
   *   config: { canvasId: 'canvas1' }
   * });
   * ```
   */
  registerDevice(deviceId: string, options: SignoPadOptions): SignoPAD {
    if (this.devices.has(deviceId)) {
      throw new Error(`Device with ID '${deviceId}' is already registered`);
    }

    const device = new SignoPAD(options);
    this.devices.set(deviceId, device);

    // Subscribe to device events and forward them
    device.deviceEvents$.subscribe(event => {
      this.managerEventSubject.next({
        type: SignoPADManagerEventType.DEVICE_EVENT,
        deviceId,
        deviceEvent: event,
        timestamp: Date.now()
      });
    });

    device.errorEvents$.subscribe(event => {
      this.managerEventSubject.next({
        type: SignoPADManagerEventType.DEVICE_ERROR,
        deviceId,
        errorEvent: event,
        timestamp: Date.now()
      });
    });

    this.managerEventSubject.next({
      type: SignoPADManagerEventType.DEVICE_REGISTERED,
      deviceId,
      timestamp: Date.now()
    });

    return device;
  }

  /**
   * Unregisters a SignoPAD device
   * @param deviceId Device identifier to unregister
   * @returns Promise resolving when device is unregistered
   * @example
   * ```typescript
   * await manager.unregisterDevice('pad1');
   * console.log('Device unregistered');
   * ```
   */
  async unregisterDevice(deviceId: string): Promise<void> {
    const device = this.devices.get(deviceId);
    if (!device) {
      throw new Error(`Device with ID '${deviceId}' is not registered`);
    }

    await device.disconnect();
    device.dispose();
    this.devices.delete(deviceId);

    this.managerEventSubject.next({
      type: SignoPADManagerEventType.DEVICE_UNREGISTERED,
      deviceId,
      timestamp: Date.now()
    });
  }

  /**
   * Gets a registered device by ID
   * @param deviceId Device identifier
   * @returns SignoPAD instance or null if not found
   * @example
   * ```typescript
   * const device = manager.getDevice('pad1');
   * if (device) {
   *   const signature = await device.captureSignature().toPromise();
   * }
   * ```
   */
  getDevice(deviceId: string): SignoPAD | null {
    return this.devices.get(deviceId) || null;
  }

  /**
   * Initializes all registered devices
   * @returns Promise resolving when all devices are initialized
   * @example
   * ```typescript
   * await manager.initializeAllDevices();
   * console.log('All devices initialized');
   * ```
   */
  async initializeAllDevices(): Promise<void> {
    const initPromises = Array.from(this.devices.values()).map(device => 
      device.initialize().catch(error => {
        console.warn('Failed to initialize device:', error.message);
        return null;
      })
    );

    await Promise.all(initPromises);
  }

  /**
   * Disconnects all registered devices
   * @returns Promise resolving when all devices are disconnected
   * @example
   * ```typescript
   * await manager.disconnectAllDevices();
   * console.log('All devices disconnected');
   * ```
   */
  async disconnectAllDevices(): Promise<void> {
    const disconnectPromises = Array.from(this.devices.values()).map(device => 
      device.disconnect().catch(error => {
        console.warn('Failed to disconnect device:', error.message);
      })
    );

    await Promise.all(disconnectPromises);
  }

  /**
   * Disposes of the manager and all registered devices
   * @example
   * ```typescript
   * manager.dispose();
   * ```
   */
  dispose(): void {
    this.devices.forEach(device => {
      device.dispose();
    });
    this.devices.clear();
    this.managerEventSubject.complete();
  }
}

// Export TypeGuards for external use
export { TypeGuards };
