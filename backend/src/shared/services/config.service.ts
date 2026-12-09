// import { Injectable } from '@nestjs/common';
// import * as dotenv from 'dotenv';

// @Injectable()
// export class ConfigService {
//   private readonly envConfig: { [key: string]: string };

//   constructor() {
//     dotenv.config();
//     this.envConfig = process.env;
//   }

//   get<T>(key: string): T {
//     const value = this.envConfig[key];
//     if (!value) {
//       throw new Error(`Config key "${key}" is not defined`);
//     }
//     return value as T;
//   }
// }
