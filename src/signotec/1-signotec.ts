import { DialogType, DocHashType, PadMode, PadState, PadType } from "./1-signotex.model";

export class Signotec {

    private padState = PadState.CLOSED;
    private dialogType = DialogType.SIGNATURE;
    private padMode = PadMode.DEFAULT;
    private padType = PadType.NONE;

    private cancelButton = -1;
    private retryButton = -1;
    private confirmButton = -1;
    private buttonTop = 0; // TODO: Controls vertical position of buttons in pixels from the top of the signature pad
    private buttonSize = 0;
    private backgroundImage: string | undefined
    private scaleFactorX = 1.0;
    private scaleFactorY = 1.0;

    private supportsRSA = false;
    private canStoreEncryptKey = false;

    private field_name = "Signature 1";
    private custom_text = "Please sign!";
    private encryption = "TRUE";
    private default_dochash: string | undefined;
    private api_dochash: string | undefined;
    private docHash_type = DocHashType.KSHA256


}