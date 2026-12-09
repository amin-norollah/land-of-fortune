import { Injectable, OnModuleInit } from '@nestjs/common';
import * as protobuf from 'protobufjs';
import * as path from 'path';
import { BattleNewsDetails } from 'src/modules/attack/models/battleNews';

@Injectable()
export class BattleNewsProtobufService implements OnModuleInit {
  private root: protobuf.Root;
  private BattleNewsBuf: protobuf.Type;

  async onModuleInit() {
    // Load the protobuf file
    this.root = await protobuf.load(path.join(__dirname, 'battleNewsData.proto'));
    this.BattleNewsBuf = this.root.lookupType('BattleNewsDetails');
  }

  serializeData(message: BattleNewsDetails): Uint8Array {
    // Verify the message before encoding
    const errMsg = this.BattleNewsBuf.verify(message);
    if (errMsg) {
      throw new Error(`Invalid message: ${errMsg} ${JSON.stringify(message)}`);
    }

    // Create a new message instance and encode it
    const messageInstance = this.BattleNewsBuf.create(message);
    const encodedArray = this.BattleNewsBuf.encode(messageInstance).finish();
    return Buffer.from(encodedArray); // Convert Uint8Array to Buffer
  }

  deserializeData(buffer: Uint8Array | Buffer): BattleNewsDetails {
    const data = new Uint8Array(buffer);

    // Decode the buffer into a message
    const decodedMessage = this.BattleNewsBuf.decode(data);

    // Convert the message to a plain object
    return this.BattleNewsBuf.toObject(decodedMessage, {
      enums: String, // enums as string names
      longs: Number, // longs as numbers
      defaults: true, // include default values
    }) as BattleNewsDetails;
  }
}
