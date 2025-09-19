import { Component } from "@angular/core";
import { STPadServer } from "./signotec";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "app-pdf-demo-3",
  imports: [FormsModule],
  template: `
    <div class="demo-container">
      <h1>PDF Digital Signing Demo 3</h1>
      <p>This demo shows how to integrate signotec devices for PDF signing.</p>

      <input id="debug_input" type="checkbox" [(ngModel)]="server.debug" />
      <label for="debug_input">Debug logs</label>
      <br />
      <button (click)="server.createConnection()">Create Connection</button>
      <button (click)="server.destroyConnection()">Destroy Connection</button>
      <button (click)="server.getInterfaceVersion()">
        Get Interface Version
      </button>
      <br />
      <input
        #inputVersion
        type="text"
        placeholder="Interface Version"
        value="3.4.0.0"
      />
      <button (click)="server.setInterfaceVersion(inputVersion.value)">
        Set Interface Version
      </button>
      <br />
      <button (click)="server.getServerVersion()">Get Server Version</button>
      <button (click)="server.batch()">Batch</button>
      <button (click)="server.searchForPads()">Search for Pads</button>
      <button (click)="server.openPad()">Open Pad</button>
      <br />
      <button (click)="server.startSelectionDialog()">Start Selection Dialog</button>
      <button (click)="server.startSignature1()">Start Signature 1</button>
      <button (click)="server.startSignature2()">Start Signature 2</button>
      <button (click)="server.startSignature3()">Start Signature 3</button>
    </div>
  `,
  styles: ``,
})
export class PdfDemo3Component {
  public server = new STPadServer();
}
