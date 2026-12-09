import { Injectable, OnModuleInit } from '@nestjs/common';
import * as protobuf from 'protobufjs';
import * as path from 'path';
import { MapBlockTiles } from 'src/modules/map/models/mapTileData.model';

@Injectable()
export class MapProtobufService implements OnModuleInit {
  private root: protobuf.Root;
  private MapBlockTiles: protobuf.Type;

  async onModuleInit() {
    // Load the protobuf file
    this.root = await protobuf.load(path.join(__dirname, 'mapTileData.proto'));
    this.MapBlockTiles = this.root.lookupType('MapBlockTiles');
  }

  serializeData(message: MapBlockTiles): Uint8Array {
    // Verify the message before encoding
    const errMsg = this.MapBlockTiles.verify(message);
    if (errMsg) {
      throw new Error(`Invalid message: ${errMsg} ${JSON.stringify(message)}`);
    }

    // Create a new message instance and encode it
    const messageInstance = this.MapBlockTiles.create(message);
    const encodedArray = this.MapBlockTiles.encode(messageInstance).finish();
    return Buffer.from(encodedArray); // Convert Uint8Array to Buffer
  }

  deserializeData(buffer: Uint8Array | Buffer): MapBlockTiles {
    const data = new Uint8Array(buffer);

    // Decode the buffer into a message
    const decodedMessage = this.MapBlockTiles.decode(data);

    // Convert the message to a plain object
    return this.MapBlockTiles.toObject(decodedMessage, {
      enums: String, // enums as string names
      longs: Number, // longs as numbers
      defaults: true, // include default values
    }) as MapBlockTiles;
  }
}
