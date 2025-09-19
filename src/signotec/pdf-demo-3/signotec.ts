declare const STPadServerLib: any;

const STPadServerLibApi = STPadServerLib.STPadServerLibApi;
const STPadServerLibCommons = STPadServerLib.STPadServerLibCommons;
const STPadServerLibDefault = STPadServerLib.STPadServerLibDefault;

export class STPadServer {
  public debug = false;
  private readonly url = "wss://local.signotecwebsocket.de:49494";
  private logCounter = 0;
  private padIndex = 0; // We can connect multi pads, so we need to store the index of the pad we want to use

  constructor() {
    this.log("constructor", "STPadServer instance created");
    STPadServerLibCommons.handleDisconnect = this.handleDisconnect.bind(this);
    STPadServerLibCommons.handleNextSignaturePoint =
      this.handleNextSignaturePoint.bind(this);
    STPadServerLibCommons.handleLogging = this.handleLogging.bind(this);

    STPadServerLibDefault.handleError = (e: any) =>
      console.log("=====TODO====== Error", e);
    STPadServerLibDefault.handleConfirmSignature = (...e: any) =>
      console.log("=====TODO====== handleConfirmSignature", ...e);
    STPadServerLibDefault.handleCancelSelection = (...e: any) =>
      console.log("=====TODO====== handleCancelSelection", ...e);
    STPadServerLibDefault.handleConfirmSelection = (...e: any) =>
      console.log("=====TODO====== handleConfirmSelection", ...e);
    STPadServerLibDefault.handleCancelSignature = (...e: any) =>
      console.log("=====TODO====== handleCancelSignature", ...e);
    // STPadServerLibDefault.handleResponse = (...e: any) => console.log("=====TODO====== handleResponse", ...e);
    STPadServerLibDefault.handleRetrySignature = (...e: any) =>
      console.log("=====TODO====== handleRetrySignature", ...e);
    STPadServerLibDefault.handleSelectionChange = (...e: any) =>
      console.log("=====TODO====== handleSelectionChange", ...e);
    STPadServerLibDefault.handleSendEvent = (...e: any) =>
      console.log("=====TODO====== handleSendEvent", ...e);
  }

  /**
   * The createConnection() function creates a connection to the WebSocket Pad Server and
   * needs to be called once before a library function can be used. Depending on the setup
   * configuration, (see the ‘Installation options’ section), the WebSocket Pad server can then be
   * addressed at "local.signotecwebsocket.de", "localhost" or "127.0.0.1" on port
   * "49494" (by default).
   */
  public createConnection() {
    this.log("createConnection", "started");
    STPadServerLibCommons.createConnection(
      "wss://local.signotecwebsocket.de:49494",
      this.onConnectionOpened.bind(this),
      this.onConnectionClosed.bind(this),
      this.onConnectionError.bind(this)
    );
    this.log("createConnection", "ended");
  }

  /**
   * The destroyConnection() function closes a connection to the signoPAD API/Web. This
   * function is also used to close the connection to the signature device, if needed. Functions can
   * then no longer be called without first creating a connection using the function
   * createConnection().
   */
  public destroyConnection(): void {
    this.log("destroyConnection", "started");
    STPadServerLibCommons.destroyConnection();
    this.log("destroyConnection", "ended");
  }

  /**
   * The getInterfaceVersion() function returns the set version of the server interface.
   * The function does not expect a parameter object.
   */
  public async getInterfaceVersion(): Promise<{
    command: "TOKEN_CMD_GET_INTERFACE_VERSION";
    interfaceVersion: string;
    returnCode: number;
    tokenId: string;
  }> {
    this.log("getInterfaceVersion", "started");
    try {
      let result = await STPadServerLibCommons.getInterfaceVersion();
      this.log("getInterfaceVersion", "Result", result);
      this.log("getInterfaceVersion", "ended");
      return result;
    } catch (error) {
      this.log("getInterfaceVersion", "error", error);
      this.log("getInterfaceVersion", "ended");
      throw error;
    }
  }

  /**
   * The setInterfaceVersion() function sets the version of the server interface to be used. The
   * version as of which a function/callback or individual parameters are available is documented
   * for each function/callback. It is recommended that you always set the server version for which
   * development is taking place, in order to ensure that the application functions correctly when a
   * newer version of the signoPAD-API/Web is installed on the client at a later point.
   */
  public async setInterfaceVersion(version: string): Promise<void> {
    this.log("setInterfaceVersion", "started", version);
    const params = new STPadServerLibCommons.Params.setInterfaceVersion(
      version
    );
    this.log("setInterfaceVersion", "generated params", params);
    try {
      const result = await STPadServerLibCommons.setInterfaceVersion(params);
      this.log("setInterfaceVersion", "Interface version has been set", result);
    } catch (error) {
      this.log("setInterfaceVersion", "error", error);
    }

    this.log("setInterfaceVersion", "ended");
  }

  /**
   * The getServerVersion() returns the version of the server. This information can be used to
   * make the behaviour of the web application dependent on the server version available.
   */
  public async getServerVersion(): Promise<{
    command: "TOKEN_CMD_GET_SERVER_VERSION";
    os: "Windows" | string;
    returnCode: number;
    serverVersion: string;
    tokenId: string;
  }> {
    this.log("getServerVersion", "started");
    try {
      const result = await STPadServerLibCommons.getServerVersion();
      this.log("getServerVersion", "Result:", result);
      this.log("getServerVersion", "ended");
      return result;
    } catch (error) {
      this.log("getServerVersion", "error", error);
      throw error;
    }
  }

  /**
   * The batch() function can be used to send several commands to the server in one request.
   * This can speed up processing and is always useful if the subsequent programme logic is not
   * dependent on the response of a command.
   * The function expects an array of any parameters from the STPadServerLibDefault or
   * STPadServerLibApi namespace.
   */
  public async batch() {
    this.log("batch", "started");
    try {
      const result = await STPadServerLibCommons.batch([
        // new STPadServerLibApi.Display.Params.getWidth(),
        // new STPadServerLibApi.Display.Params.getHeight(),
        new STPadServerLibCommons.Params.getServerVersion(),
        new STPadServerLibCommons.Params.getInterfaceVersion(),
      ]);
      this.log("batch", "Result", result);
      this.log("batch", "ended");
    } catch (error) {
      this.log("batch", "Error occurred", error);
      throw error;
    }
  }

  /**
   * The searchForPads() function starts a search for connected signature devices. If devices are
   * found, their properties are determined and returned in the respons
   */
  public async searchForPads(): Promise<{
    command: "TOKEN_CMD_SEARCH_FOR_PADS";
    foundPads: {
      /**
       * Bit field describing the properties of a device; see
       * section ‘Device properties’ (from Version 1.3.0.0)
       */
      capabilities: string; // "2031591" - Number as string
      /**
       *  Number of the COM port to which the device is connected
       */
      comPort: string; // "0" - Number as string
      /**
       * Connection type of the device; see section ‘Connection types’
       */
      connectionType: string; // "1" - Number as string
      /**
       * Firmware version (major.minor) of the device
       */
      firmwareVersion: string; // "1.37" - Number as string
      /**
       *  Unique ID of the device (as an integer)
       */
      index: string; // "0" - Number as string
      /**
       * IP address of the device
       */
      ipAddress: string; // "" - Number as string
      /**
       * Serial number of the device
       */
      serialNumber: string; // "1500121335" - Number as string
      /**
       *  Model number of the device; see section ‘Model numbers’
       */
      type: number; // 15 See section ‘List for pad search’ - Default "HID"
    }[];
    returnCode: number; // 0
    tokenId: "TOKEN_CMD_SEARCH_FOR_PADS_0";
  }> {
    this.log("searchForPads", "started");
    const params = new STPadServerLibDefault.Params.searchForPads();
    params.setPadSubset("HID");
    this.log("searchForPads", "generated params", params);
    try {
      const result = await STPadServerLibDefault.searchForPads(params);
      this.log("searchForPads", "Result", result);
      this.log("searchForPads", "ended");
      return result;
    } catch (error) {
      this.log("searchForPads", "Error occurred", error);
      throw error;
    }
  }

  /**
   * The openPad() function opens the connection to a device.
   */
  public async openPad(): Promise<{
    command: "TOKEN_CMD_OPEN_PAD";
    padInfo: {
      /* Width of the signing dialog without toolbar in px */
      dialogWidth: number; // 800;
      /* Height of the signing dialog without toolbar in px */
      dialogHeight: number; // 424;
      /** Width of the display in px */
      displayWidth: number; // 800;
      /* Height of the display in px */
      displayHeight: number; // 480;
      /* Resolution of the display in dpi */
      displayResolution: number; // 188;
      /* Sampling rate of the pad in Hz */
      samplingRate: number; // 250;
      /* Resolution of the sensor (in px) in x direction */
      xResolution: number; // 2400;
      /* Resolution of the sensor (in px) in y direction */
      yResolution: number; // 1440;
    };
    returnCode: number; // 188;
    tokenId: string; // "TOKEN_CMD_OPEN_PAD_0";
  }> {
    this.log("openPad", "started");
    const params = new STPadServerLibDefault.Params.openPad(this.padIndex);
    this.log("openPad", "generated params", params);
    try {
      const result = await STPadServerLibDefault.openPad(params);
      this.log("openPad", "Result", result);
      this.log("openPad", "ended");
      return result;
    } catch (error) {
      this.log("openPad", "Error occurred", error);
      throw error;
    }
  }

  /**
   * The startSelectionDialog() function displays a dialog with freely configurable selection
   * fields, as well as ‘Cancel’ and ‘Confirm’ buttons, provided that a connection has been opened
   * beforehand using the openPad() command. The selection fields are dynamically positioned,
   * depending on the text length and size of the signature device screen, and divided into several
   * pages if necessary. If the value of a selection field is changed by a user through clicking it, a
   * handleSelectionChanged() type event is triggered. If the ‘Cancel’ button is pressed, a
   * cancelSelection() type event is triggered. If the ‘Confirm’ button on the last page is
   * pressed, a confirmSelection() type event is triggered. If the ‘Confirm’ button on a
   * previous page is pressed, the next page is displayed without informing the application. If an
   * error occurs here, the handleError() callback is triggered.
   */
  public async startSelectionDialog(): Promise<{
    command: "TOKEN_CMD_SELECTION_DIALOG";
    returnCode: number; // 0;
    tokenId: string; // "TOKEN_CMD_SELECTION_DIALOG_2";
  }> {
    this.log("startSelectionDialog", "started");
    const params = new STPadServerLibDefault.Params.startSelectionDialog();
    params.addCheckboxInformation([
      {
        id: "Milad: Signature 1",
        text: "Milad: Please sign",
        checked: false,
        required: true,
      },
    ]);
    this.log("startSelectionDialog", "generated params", params);
    try {
      const result = await STPadServerLibDefault.startSelectionDialog(params);
      this.log("startSelectionDialog", "Result", result);
      this.log("startSelectionDialog", "ended");
      return result;
    } catch (error) {
      this.log("startSelectionDialog", "Error occurred", error);
      throw error;
    }
  }

  /**
   * The startSignature() function starts the signature capture process, provided a connection
   * has been opened beforehand using the openPad() command.
   * Please note: The values padEncryption, docHash, encryptionCert and
   * encryptionCertOnlyWhenEmpty are set with the setter call enablePadEncryption(docHash,
   * encryptionCert, encryptionCertOnlyWhenEmpty). The value padEncryption is set to true
   * when enablePadEncryption is called.
   */
  public async startSignature1() {
    this.log("startSignature1", "started");
    const params = new STPadServerLibDefault.Params.startSignature();
    params.setFieldName("Customer Signature");
    params.setCustomText("Please sign here!");
    this.log("startSignature1", "generated params", params);
    try {
      const result = await STPadServerLibDefault.startSignature(params);
      this.log("startSignature1", "Result", result);
      this.log("startSignature1", "ended");
      return result;
    } catch (error) {
      this.log("startSignature1", "Error occurred", error);
      throw error;
    }
  }

  public async startSignature2() {
    this.log("startSignature2", "started");
    const params = new STPadServerLibDefault.Params.startSignature();
    params.setDialogImage(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAMSURBVBhXY/j//z8ABf4C/qc1gYQAAAAASUVORK5CYII="
    );
    params.enablePadEncryption(
      "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
      "MIICqTCCAZGgAwIBAgIBATANBgkqhkiXy1bpSA==",
      true
    );
    this.log("startSignature2", "generated params", params);
    try {
      const result = await STPadServerLibDefault.startSignature(params);
      this.log("startSignature2", "Result", result);
      this.log("startSignature2", "ended");
      return result;
    } catch (error) {
      this.log("startSignature2", "Error occurred", error);
      throw error;
    }
  }

  public async startSignature3() {
    this.log("startSignature3", "started");
    const params = new STPadServerLibDefault.Params.startSignature();
    const textLayout = {} as any;
    textLayout.id = 0;
    textLayout.textBlocks = [];
    textLayout.textBlocks[0] = {};
    textLayout.textBlocks[0].text = "I confirm this agreement.";
    textLayout.textBlocks[0].width = 100;
    textLayout.textBlocks[0].height = 60;
    textLayout.textBlocks[0].maxFontSize = 100;
    textLayout.textBlocks[0].constant = true;

    textLayout.textBlocks[1] = {};
    textLayout.textBlocks[1].width = 100;
    textLayout.textBlocks[1].height = 7;

    textLayout.textBlocks[2] = {};
    textLayout.textBlocks[2].text = "Account:";
    textLayout.textBlocks[2].width = 32;
    textLayout.textBlocks[2].height = 17;
    textLayout.textBlocks[2].fontStyle = [];
    textLayout.textBlocks[2].fontStyle[0] =
      STPadServerLibDefault.FontStyle.UNDERLINE;
    textLayout.textBlocks[2].maxFontSize = 100;
    textLayout.textBlocks[2].fontSizeId = 0;

    textLayout.textBlocks[3] = {};
    textLayout.textBlocks[3].width = 2;
    textLayout.textBlocks[3].height = 17;

    textLayout.textBlocks[4] = {};
    textLayout.textBlocks[4].text = "Agreement ID:";
    textLayout.textBlocks[4].width = 32;
    textLayout.textBlocks[4].height = 17;
    textLayout.textBlocks[4].fontStyle = [];
    textLayout.textBlocks[4].fontStyle[0] =
      STPadServerLibDefault.FontStyle.UNDERLINE;
    textLayout.textBlocks[4].maxFontSize = 100;
    textLayout.textBlocks[4].fontSizeId = 0;

    textLayout.textBlocks[5] = {};
    textLayout.textBlocks[5].width = 2;
    textLayout.textBlocks[5].height = 17;

    textLayout.textBlocks[6] = {};
    textLayout.textBlocks[6].text = "Name:";
    textLayout.textBlocks[6].width = 32;
    textLayout.textBlocks[6].height = 17;
    textLayout.textBlocks[6].fontStyle = [];
    textLayout.textBlocks[6].fontStyle[0] =
      STPadServerLibDefault.FontStyle.UNDERLINE;
    textLayout.textBlocks[6].maxFontSize = 100;
    textLayout.textBlocks[6].fontSizeId = 0;

    textLayout.textBlocks[7] = {};
    textLayout.textBlocks[7].text = "123456";
    textLayout.textBlocks[7].width = 32;
    textLayout.textBlocks[7].height = 16;
    textLayout.textBlocks[7].maxFontSize = 100;
    textLayout.textBlocks[7].fontSizeId = 1;

    textLayout.textBlocks[8] = {};
    textLayout.textBlocks[8].width = 2;
    textLayout.textBlocks[8].height = 16;

    textLayout.textBlocks[9] = {};
    textLayout.textBlocks[9].text = "7890";
    textLayout.textBlocks[9].width = 32;
    textLayout.textBlocks[9].height = 16;
    textLayout.textBlocks[9].maxFontSize = 100;
    textLayout.textBlocks[9].fontSizeId = 1;

    textLayout.textBlocks[10] = {};
    textLayout.textBlocks[10].width = 2;
    textLayout.textBlocks[10].height = 16;
    
    textLayout.textBlocks[11] = {};
    textLayout.textBlocks[11].text = "John Doe";
    textLayout.textBlocks[11].width = 32;
    textLayout.textBlocks[11].height = 16;
    textLayout.textBlocks[11].maxFontSize = 100;
    textLayout.textBlocks[11].fontSizeId = 1;
    params.setTextLayout(textLayout);
    this.log("startSignature3", "generated params", params);
    try {
      const result = await STPadServerLibDefault.startSignature(params);
      this.log("startSignature3", "Result", result);
      this.log("startSignature3", "ended");
      return result;
    } catch (error) {
      this.log("startSignature3", "Error occurred", error);
      throw error;
    }
  }

  // --------------- HELPERS -----------------
  private onConnectionOpened(e: any) {
    this.log("onConnectionOpened", "Connection opened", e);
  }
  private onConnectionClosed(e: any) {
    this.log("onConnectionClosed", "Connection closed");
  }
  private onConnectionError(error: Event) {
    this.log("onConnectionError", `Connection error: ${error}`);
  }

  /**
   * The handleDisconnect() callback is called as soon as the connection to a device is
   * interrupted through an external event (for example, unplugging the device). It will only be
   * called for a device that has been opened beforehand using the
   * STPadServerLibDefault.openPad() or STPadServerLibApi.Device.open() functions.
   */
  private handleDisconnect(padIndex: number) {
    this.log("EVENT", `handleDisconnect`, padIndex);
  }

  /**
   * The handleNextSignaturePoint() callback is called for each captured point during the
   * signing process. The web application can use this event to render the signature in real time.
   * The resolution of the data is not suitable for use as biometric data. Please use SignData
   * instead, which you can retrieve using the STPadServerLibDefault.getSignatureData() or
   * STPadServerLib.Api.Signature.getSignData() functions
   */
  private handleNextSignaturePoint(x: number, y: number, p: number) {
    this.log("EVENT", `handleNextSignaturePoint`, x, y, p);
  }

  /*
   * The handleLogging() callback is called to transfer information that can be logged by the
   * application, if required.
   */
  private handleLogging(message: string) {
    if (this.debug) {
      console.log("STPadServer Log:", message);
    }
  }

  private log(category: string, ...message: any[]) {
    console.log(
      `[STPadServer ${++this.logCounter}] / [${category}]:`,
      ...message
    );
  }
}
