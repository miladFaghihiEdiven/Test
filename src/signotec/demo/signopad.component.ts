import { 
  Colors, 
  CompressionMode, 
  DeviceModel, 
  EncryptionMode, 
  JustifyMode, 
  SignoPadOptions,
  FileType,
  TextAlignment,
  LCDCaptureMode,
  ConfigPresets,
  DeviceSpecifications,
  SignatureData,
  DeviceInfo,
  ConnectionState,
  DeviceEventType,
  SignatureEventType,
  ErrorCode,
  CheckboxInfo,
  TextLayout,
  TextBlock,
  FontStyle
} from "./../signopad.model";
import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from "@angular/core";
import { SignoPAD, SignoPadUtils } from "../signotec";
import { Subscription } from "rxjs";
import { NgFor, NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";

interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  data?: any;
}

interface DemoConfig {
  deviceModel: DeviceModel;
  penColor: string;
  penWidth: number;
  compressionMode: CompressionMode;
  encryptionMode: EncryptionMode;
  imageFormat: FileType;
  enableBacklight: boolean;
  backlightBrightness: number;
  captureTimeout: number;
  usePreset: string;
}

@Component({
  selector: "app-signopad",
  imports: [NgFor, NgIf, FormsModule],
  templateUrl: "./signopad.component.html",
  styleUrls: ["./signopad.component.scss"],
})
export class SignoPadComponent {
 

}
