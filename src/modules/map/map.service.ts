// import { Injectable } from '@nestjs/common';
// import { MapCoordinate, MapBlock, MapItemCode, MapItemList, MapBlockCompressed } from './models/map.model';

// @Injectable()
// export class MapService {
//   generateBlock(coordinate: MapCoordinate): MapBlock {
//     //generate items
//     const mapCode: MapItemCode[] = [
//       'fa1',
//       'fa2',
//       'fa3',
//       'fa4',
//       'fa5',
//       'la',
//       'mo1',
//       'mo2',
//       'mo3',
//       'se0',
//       'se1',
//       'se2',
//       'se3',
//       'se4',
//       'se5',
//       'se6',
//       'vi',
//     ];
//     const tmpItems: MapItemList[] = [];
//     for (let i = 0; i < 9; i++) {
//       const randomIndex = Math.floor(Math.random() * mapCode.length);

//       const tmp: MapItemList = {
//         id: i,
//         code: mapCode[randomIndex],
//       };
//       const village = this.setVillage(tmp.code, coordinate);
//       const rotate = this.setRotate(tmp.code);
//       tmp.extra = this.setExtra(rotate, village);
//       tmpItems.push(tmp);
//     }

//     const result: MapBlock = {
//       id: 0,
//       coordinate: coordinate,
//       items: tmpItems,
//     };

//     return result;
//   }

//   compressed(blocks: MapBlock[]): MapBlockCompressed[] {
//     return blocks.map((block) => {
//       return {
//         id: block.id,
//         c: `${block.coordinate.x},${block.coordinate.y}`,
//         i: block.items.map((item) => {
//           return {
//             id: item.id,
//             c: item.code,
//             e: item.extra,
//           };
//         }),
//       };
//     });
//   }

//   private setVillage(type: MapItemCode, coordinate: MapCoordinate): MapVillage | undefined {
//     return ['vi'].includes(type.substring(0, 2))
//       ? {
//           id: 0,
//           name: this.generateRandomString(12),
//           level: Math.ceil(Math.random() * 5),
//           coordinate: coordinate,
//         }
//       : undefined;
//   }

//   private setRotate(type: MapItemCode) {
//     return ['fa', 'la'].includes(type.substring(0, 2)) ? Math.floor(Math.random() * 6) : 0;
//   }

//   private setExtra(rotate: number, village?: MapVillage) {
//     const str: string[] = [];

//     //rotation
//     str.push(rotate ? `r${rotate}` : '');

//     //village
//     str.push(village ? `v-${village.level}-${village.name}` : '');

//     const result = str.filter((x) => x !== '').join(',');
//     return result !== '' ? result : undefined;
//   }

//   ///test
//   private generateRandomString(length) {
//     let result = '';
//     const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
//     const charactersLength = characters.length;
//     for (let i = 0; i < length; i++) {
//       result += characters.charAt(Math.floor(Math.random() * charactersLength));
//     }
//     return result;
//   }
// }
