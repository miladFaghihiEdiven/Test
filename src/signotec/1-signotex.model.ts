/**
 * Device connection states
 * Represents the current connection status of the device
 */
export enum PadState {
  /** Device is disconnected/closed */
  CLOSED = 0,

  /** Device is connected and ready/open */
  OPENED = 1
}

/**
 * Dialog types for signature capture modes
 * Different types of dialogs that can be displayed on the device
 */
export enum DialogType {
  /** Signature dialog */
  SIGNATURE = 0,
  
  /** PDF dialog */
  PDF = 1
}

/**
 * Pad operation modes for SignoPAD device control
 * Defines the operational mode of the SignoPAD device
 */
export enum PadMode {
  /** Default mode - uses simplified API operations */
  DEFAULT = 0,
  
  /** API mode - uses advanced API operations with full control */
  API = 1
}

/**
 * Device pad types used in the original SignoPAD API
 * Maps to the padTypes constants in the original implementation
 */
export enum PadType {
  /** No connection */
  NONE = 0,

  /** Sigma USB connection */
  SIGMA_USB = 1,
  
  /** Sigma Serial connection */
  SIGMA_SERIAL = 2,
  
  /** Zeta USB connection */
  ZETA_USB = 5,
  
  /** Zeta Serial connection */
  ZETA_SERIAL = 6,
  
  /** Omega USB connection */
  OMEGA_USB = 11,
  
  /** Omega Serial connection */
  OMEGA_SERIAL = 12,
  
  /** Gamma USB connection */
  GAMMA_USB = 15,
  
  /** Gamma Serial connection */
  GAMMA_SERIAL = 16,
  
  /** Delta USB connection */
  DELTA_USB = 21,
  
  /** Delta Serial connection */
  DELTA_SERIAL = 22,
  
  /** Delta IP connection */
  DELTA_IP = 23,
  
  /** Alpha USB connection */
  ALPHA_USB = 31,
  
  /** Alpha Serial connection */
  ALPHA_SERIAL = 32,
  
  /** Alpha IP connection */
  ALPHA_IP = 33
}

/**
 * Device capabilities flags
 * Bitfield values for device feature detection
 */
export enum DeviceCapabilities {
  /** Device has color display */
  HAS_COLOR_DISPLAY = 0x00000001,
  
  /** Device has backlight */
  HAS_BACKLIGHT = 0x00000002,
  
  /** Device supports vertical scrolling */
  SUPPORTS_VERTICAL_SCROLLING = 0x00000004,
  
  /** Device supports horizontal scrolling */
  SUPPORTS_HORIZONTAL_SCROLLING = 0x00000008,
  
  /** Device supports pen scrolling */
  SUPPORTS_PEN_SCROLLING = 0x00000010,
  
  /** Device supports service menu */
  SUPPORTS_SERVICE_MENU = 0x00000020,
  
  /** Device supports RSA encryption */
  SUPPORTS_RSA = 0x00000040,
  
  /** Device supports content signing */
  SUPPORTS_CONTENT_SIGNING = 0x00000080,
  
  /** Device supports H2 content signing */
  SUPPORTS_H2_CONTENT_SIGNING = 0x00000100,
  
  /** Device can generate signature keys */
  CAN_GENERATE_SIGN_KEY = 0x00000200,
  
  /** Device can store signature keys */
  CAN_STORE_SIGN_KEY = 0x00000400,
  
  /** Device can store encryption keys */
  CAN_STORE_ENCRYPT_KEY = 0x00000800,
  
  /** Device can sign external hash */
  CAN_SIGN_EXTERNAL_HASH = 0x00001000,
  
  /** Device supports RSA password */
  SUPPORTS_RSA_PASSWORD = 0x00002000,
  
  /** Device supports secure mode password */
  SUPPORTS_SECURE_MODE_PASSWORD = 0x00004000,
  
  /** Device supports 4096-bit keys */
  SUPPORTS_4096_BIT_KEYS = 0x00008000,
  
  /** Device has NFC reader */
  HAS_NFC_READER = 0x00010000,
  
  /** Device supports key pad */
  SUPPORTS_KEY_PAD = 0x00020000,
  
  /** Device supports 32-key pad */
  SUPPORTS_KEY_PAD_32 = 0x00040000,
  
  /** Device has display */
  HAS_DISPLAY = 0x00080000,
  
  /** Device supports RSA sign password */
  SUPPORTS_RSA_SIGN_PASSWORD = 0x00100000
}

/**
 * Display target types
 * Specifies which layer to render content on
 */
export enum Target {
  /** Foreground layer */
  FOREGROUND = 0,
  
  /** Background layer */
  BACKGROUND = 1,
  
  /** Overlay layer */
  OVERLAY = 2
}

/**
 * Document hash types for encryption
 * Hash algorithms used for document verification
 */
export enum DocHashType {
  /** K-SHA-1 hash algorithm */
  KSHA1 = 0,

  /** K-SHA-256 hash algorithm */
  KSHA256 = 1
}

/**
 * RSA signature schemes for encryption
 * Cryptographic schemes used for digital signatures
 */
export enum RsaScheme {
  /** No RSA scheme */
  NONE = "NONE",
  
  /** No hash OID scheme */
  NO_OID = "NO_HASH_OID",
  
  /** PKCS#1 v1.5 scheme */
  PKCS1_V1_5 = "PKCS1_V1_5",
  
  /** PSS (Probabilistic Signature Scheme) */
  PSS = "PSS"
}

/**
 * Certificate types for RSA operations
 * Different certificate formats supported
 */
export enum CertType {
  /** Certificate in DER format */
  CERT_DER = "CERT_DER",
  
  /** Certificate Signing Request in DER format */
  CSR_DER = "CSR_DER",
  
  /** Certificate in PEM format */
  CERT_PEM = "CERT_PEM",
  
  /** Certificate Signing Request in PEM format */
  CSR_PEM = "CSR_PEM"
}

/**
 * Hash value types for RSA operations
 * Different hash combination modes
 */
export enum HashValue {
  /** Combined hash value */
  COMBINATION = "COMBINATION",
  
  /** First hash value */
  HASH1 = "HASH1",
  
  /** Second hash value */
  HASH2 = "HASH2"
}


/**
 * TODO: Test and verify these enums
 */

// export enum DisplayButton {
//     Hidden = -1,
//     Disabled = 0,
//     Enabled = 1
// }