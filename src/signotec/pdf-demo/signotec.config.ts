/**
 * Configuration settings for signotec device integration
 * Based on the original demo implementation
 */

export interface SignotecConfig {
  wsUri: string;
  deviceSettings: DeviceSettings;
  timeouts: TimeoutSettings;
  security: SecuritySettings;
}

export interface DeviceSettings {
  field_name: string;
  custom_text: string;
  encryption: string;
  docHash_type: number;
  sha256_dochash: string;
  encryption_cert: string;
  encryption_cert_only_when_empty: string;
  rsa_scheme: number;
  certtype: number;
}

export interface TimeoutSettings {
  connectionTimeout: number;
  signatureTimeout: number;
  deviceResponseTimeout: number;
}

export interface SecuritySettings {
  enableEncryption: boolean;
  validateCertificates: boolean;
  requireSecureConnection: boolean;
}

/**
 * Default configuration based on original demo
 */
export const DEFAULT_SIGNOTEC_CONFIG: SignotecConfig = {
  wsUri: "wss://local.signotecwebsocket.de:49494",
  
  deviceSettings: {
    field_name: "PDF Signature",
    custom_text: "Please sign the PDF document",
    encryption: "TRUE",
    docHash_type: 1, // kSha256
    sha256_dochash: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
    encryption_cert: "MIICqTCCAZGgAwIBAgIBATANBgkqhkiG9w0BAQUFADAYMRYwFAYDVQQKEw1EZW1vIHNpZ25vdGVjMB4XDTE1MTAwNzA5NDc1MFoXDTI1MTAwNDA5NDc1MFowGDEWMBQGA1UEChMNRGVtbyBzaWdub3RlYzCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAOFFpsZexYW28Neznn26Bp9NVCJywFFj1QYXg3DDsaSyr6ubuqXKSC4jkenIGBnom/zKPxwPDtNXuy+nyDYFXYNn87TUdh/51CCr3uk9kR9hvRIzBKwkOx0DGLdCoSGAKDOPHwx1rE0m/SOqYOQh6XFjlybw+KzDZcPvhf2Fq/IFNXHpk8m0YHMAReW8q34CYjk9ZtcIlrcYGTikQherOtYM8CaEUPDd6vdJgosGWEnDeNXDCAIWTFc5ECJm9Hh7a47eF3BG5Pjl1QfOSA8lQBV5eTjQc1n1rWCWULt143nIbN5yCFrn0D8W6+eKJV5urETxWUQ208iqgeU1bIgKSEUCAwEAATANBgkqhkiG9w0BAQUFAAOCAQEAt2ax8iwLFoOmlAOZTQcRQtjxseQAhgOTYL/vEP14rPZhF1/gkI9ZzhESdkqR8mHIIl7FnfBg9A2v9ZccC7YgRb4bCXNzv6TIEyz4EYXNkIq8EaaQpvsX4+A5jKIP0PRNZUaLJaDRcQZudd6FMyHxrHtCUTEvORzrgGtRnhBDhAMiSDmQ958t8RhET6HL8C7EnL7f8XBMMFR5sDC60iCu/HeIUkCnx/a2waZ13QvhEIeUBmTRi9gEjZEsGd1iZmgf8OapTjefZMXlbl7CJBymKPJgXFe5mD9/yEMFKNRy5Xfl3cB2gJka4wct6PSIzcQVPaCts6I0V9NfEikXy1bpSA==",
    encryption_cert_only_when_empty: "TRUE",
    rsa_scheme: 1, // PSS
    certtype: 1 // kCert_DER
  },
  
  timeouts: {
    connectionTimeout: 5000, // 5 seconds
    signatureTimeout: 30000, // 30 seconds
    deviceResponseTimeout: 10000 // 10 seconds
  },
  
  security: {
    enableEncryption: true,
    validateCertificates: true,
    requireSecureConnection: true
  }
};

/**
 * Device states from original implementation
 */
export const PAD_STATES = {
  closed: 0,
  opened: 1
} as const;

/**
 * Dialog types from original implementation
 */
export const DIALOG_TYPES = {
  signatur: 1
} as const;

/**
 * Pad modes from original implementation
 */
export const PAD_MODES = {
  Default: 0
} as const;

/**
 * Document hash types
 */
export const DOC_HASH_TYPES = {
  kSha256: 1
} as const;

/**
 * RSA schemes
 */
export const RSA_SCHEMES = {
  PSS: 1
} as const;

/**
 * Certificate types
 */
export const CERT_TYPES = {
  kCert_DER: 1
} as const;
