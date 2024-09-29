import { Injectable } from '@nestjs/common';

@Injectable()
export class GeneralService {
  constructor() {}

  getDifferenceInHours(date1: Date, date2: Date): number {
    const diffInMilliseconds = Math.abs(new Date(date2).getTime() - new Date(date1).getTime());
    const diffInHours = diffInMilliseconds / (1000 * 60 * 60);
    return diffInHours;
  }

  /**
   * Maps a given value to the range [min, max] by clamping
   * the value to the provided range and then scaling it accordingly.
   * @param value - The value to be mapped.
   * @param min - The minimum value of the target range.
   * @param max - The maximum value of the target range.
   * @param sourceMin - The minimum value of the source range.
   * @param sourceMax - The maximum value of the source range.
   * @returns The mapped value within the target range.
   */
  mapToRange(
    value: number,
    min: number = -1,
    max: number = 1,
    sourceMin: number = -100,
    sourceMax: number = 100
  ): number {
    // Clamp the value to the source range
    const clampedValue = Math.max(sourceMin, Math.min(sourceMax, value));

    // Scale the value to the target range
    return ((clampedValue - sourceMin) / (sourceMax - sourceMin)) * (max - min) + min;
  }

  /**
   * Calculates the new average given the current average, the length of the sequence,
   * and the new value to be added to the sequence.
   * @param avg - The current average of the sequence.
   * @param sequenceLength - The length of the sequence.
   * @param value - The new value to be added to the sequence. Can be `undefined`.
   * @returns The new average of the sequence, or `undefined` if `value` is `undefined`.
   */
  calculateNewAverage(avg: number, sequenceLength: number, value: number | undefined): number | undefined {
    if (value === undefined) {
      return undefined;
    }

    const mappedValue = this.mapToRange(value, 0, 1, -1, 1);
    return (avg * (sequenceLength - 1) + mappedValue) / sequenceLength;
  }

  /**
   * Security
   *
   * Function to escape % and _ in searchPhrase
   *
   * If you're performing a LIKE query with the search phrase,
   * certain characters (like % or _) have special meaning in SQL,
   * and you should escape them. PostgreSQL allows escaping special
   * characters in LIKE queries using the ESCAPE keyword.
   */
  escapeSearchPhrase(phrase: string): string {
    return phrase.replace(/[%_]/g, '\\$&');
  }
}
