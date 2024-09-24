import { Injectable, OnModuleInit } from '@nestjs/common';
import * as protobuf from 'protobufjs';
import * as path from 'path';
import { BattleReportDetails } from '../../../modules/attack/models/battleReport';

@Injectable()
export class BattleReportsProtobufService implements OnModuleInit {
  private root: protobuf.Root;
  private BattleReportBuf: protobuf.Type;

  async onModuleInit() {
    // Load the protobuf file
    this.root = await protobuf.load(path.join(__dirname, 'battleReportsData.proto'));
    this.BattleReportBuf = this.root.lookupType('BattleReportDetails');
  }

  serializeData(message: BattleReportDetails): Uint8Array {
    // Verify the message before encoding
    const errMsg = this.BattleReportBuf.verify(message);
    if (errMsg) {
      throw new Error(`Invalid message: ${errMsg} ${JSON.stringify(message)}`);
    }

    // Create a new message instance and encode it
    const messageInstance = this.BattleReportBuf.create(message);
    const encodedArray = this.BattleReportBuf.encode(messageInstance).finish();
    return Buffer.from(encodedArray); // Convert Uint8Array to Buffer
  }

  deserializeData(buffer: Uint8Array | Buffer): BattleReportDetails {
    const data = new Uint8Array(buffer);

    // Decode the buffer into a message
    const decodedMessage = this.BattleReportBuf.decode(data);

    // Convert the message to a plain object
    return this.BattleReportBuf.toObject(decodedMessage, {
      enums: String, // enums as string names
      longs: Number, // longs as numbers
      defaults: true, // include default values
    }) as BattleReportDetails;
  }
}
