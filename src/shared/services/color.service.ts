import { Injectable } from '@nestjs/common';
import { MapCoordinate } from 'src/modules/map/models/map.model';

@Injectable()
export class ColorService {
  constructor() {}

  generateRandomColorHex(): string {
    const randomHue = Math.floor(Math.random() * 360); //random hue between 0 and 360 degree
    const saturation = 100;
    const brightness = Math.ceil(Math.random() * 30 + 20); // between 30 to 50

    return this.hslToHex(randomHue, saturation, brightness);
  }

  generateColorHexBasedOnMapLocation(coordinate: MapCoordinate): string {
    //generate a consistent hue based on the coordinate
    let hue =
      (Math.abs(coordinate.x) * Math.ceil(Math.random() * 50 + 47) +
        Math.abs(coordinate.y) * Math.ceil(Math.random() * 30 + 33)) %
      360;
    if (hue > 60 && hue < 90) {
      hue += 30; //remove green colors
    }
    const saturation = 100;
    const brightness = 30;

    return this.hslToHex(hue, saturation, brightness);
  }

  private hslToHex(hue: number, saturation: number, lightness: number) {
    lightness /= 100;
    const a = (saturation * Math.min(lightness, 1 - lightness)) / 100;
    const f = (n) => {
      const k = (n + hue / 30) % 12;
      const color = lightness - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color)
        .toString(16)
        .padStart(2, '0'); //convert to Hex and prefix "0" if needed
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
}
