import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
// const isDevelopment = true;

async function main() {
  // Create resource types
  await prisma.resourceTypes.createMany({
    data: [
      {
        name: 'wood',
      },
      {
        name: 'stone',
      },
      {
        name: 'iron',
      },
      {
        name: 'food',
      },
    ],
  });

  // Create tasks
  await prisma.tasks.createMany({
    data: [
      ////////////////////////////////
      //friends
      {
        image: 'referral-0',
        code: 'referral',
        check: false,
        reward: 1000,
        link: '',
        condition: '{"invites":3}',
        command: 'referral',
      },
      {
        image: 'referral-0',
        code: 'referral',
        check: false,
        reward: 3000,
        link: '',
        condition: '{"invites":6}',
        command: 'referral',
      },
      {
        image: 'referral-1',
        code: 'referral',
        check: false,
        reward: 5000,
        link: '',
        condition: '{"invites":10}',
        command: 'referral',
      },
      {
        image: 'referral-1',
        code: 'referral',
        check: false,
        reward: 15000,
        link: '',
        condition: '{"invites":20}',
        command: 'referral',
      },
      {
        image: 'referral-2',
        code: 'referral',
        check: false,
        reward: 30000,
        link: '',
        condition: '{"invites":30}',
        command: 'referral',
      },
      {
        image: 'referral-2',
        code: 'referral',
        check: false,
        reward: 150000,
        link: '',
        condition: '{"invites":100}',
        command: 'referral',
      },
      {
        image: 'referral-3',
        code: 'referral',
        check: false,
        reward: 1250000,
        link: '',
        condition: '{"invites":1000}',
        command: 'referral',
      },
      {
        image: 'referral-3',
        code: 'referral',
        check: false,
        reward: 15000000,
        link: '',
        condition: '{"invites":10000}',
        command: 'referral',
      },

      ////////////////////////////////
      //tutorials
      {
        image: 'tutorials-0',
        code: 'tutorial.1',
        check: true,
        reward: 1000,
        link: '',
        command: 'tutorial',
      },

      ////////////////////////////////
      //social media
      {
        image: 'youtube',
        code: 'social_media.youtube',
        check: true,
        reward: 1000,
        link: 'https://www.youtube.com/@Fortunehunters-official',
        condition: '{"youtube":true}',
        command: 'social_media',
      },
      {
        image: 'x',
        code: 'social_media.x',
        check: true,
        reward: 1000,
        link: 'https://x.com/fortunehunterss',
        condition: '{"x":true}',
        command: 'social_media',
      },
      {
        image: 'telegram',
        code: 'social_media.telegram',
        check: true,
        reward: 1000,
        link: 'https://t.me/fortune_hunters_official',
        condition: '{"telegram":true}',
        command: 'social_media',
      },

      ////////////////////////////////
      //In game
      // Wood tasks
      {
        image: 'wood-0',
        code: 'game.resource',
        check: false,
        reward: 250,
        link: '',
        condition: '{"wood":500}',
        command: 'game',
      },
      {
        image: 'wood-0',
        code: 'game.resource',
        check: false,
        reward: 500,
        link: '',
        condition: '{"wood":1000}',
        command: 'game',
      },
      {
        image: 'wood-1',
        code: 'game.resource',
        check: false,
        reward: 1000,
        link: '',
        condition: '{"wood":2500}',
        command: 'game',
      },
      {
        image: 'wood-2',
        code: 'game.resource',
        check: false,
        reward: 2500,
        link: '',
        condition: '{"wood":5000}',
        command: 'game',
      },
      {
        image: 'wood-3',
        code: 'game.resource',
        check: false,
        reward: 15000,
        link: '',
        condition: '{"wood":50000}',
        command: 'game',
      },

      // Food tasks
      {
        image: 'food-0',
        code: 'game.resource',
        check: false,
        reward: 250,
        link: '',
        condition: '{"food":500}',
        command: 'game',
      },
      {
        image: 'food-0',
        code: 'game.resource',
        check: false,
        reward: 500,
        link: '',
        condition: '{"food":1000}',
        command: 'game',
      },
      {
        image: 'food-1',
        code: 'game.resource',
        check: false,
        reward: 1000,
        link: '',
        condition: '{"food":2500}',
        command: 'game',
      },
      {
        image: 'food-2',
        code: 'game.resource',
        check: false,
        reward: 2500,
        link: '',
        condition: '{"food":5000}',
        command: 'game',
      },
      {
        image: 'food-3',
        code: 'game.resource',
        check: false,
        reward: 15000,
        link: '',
        condition: '{"food":50000}',
        command: 'game',
      },

      // Iron tasks
      {
        image: 'iron-0',
        code: 'game.resource',
        check: false,
        reward: 250,
        link: '',
        condition: '{"iron":500}',
        command: 'game',
      },
      {
        image: 'iron-0',
        code: 'game.resource',
        check: false,
        reward: 500,
        link: '',
        condition: '{"iron":1000}',
        command: 'game',
      },
      {
        image: 'iron-1',
        code: 'game.resource',
        check: false,
        reward: 1000,
        link: '',
        condition: '{"iron":2500}',
        command: 'game',
      },
      {
        image: 'iron-2',
        code: 'game.resource',
        check: false,
        reward: 2500,
        link: '',
        condition: '{"iron":5000}',
        command: 'game',
      },
      {
        image: 'iron-3',
        code: 'game.resource',
        check: false,
        reward: 15000,
        link: '',
        condition: '{"iron":50000}',
        command: 'game',
      },

      // Stone tasks
      {
        image: 'stone-0',
        code: 'game.resource',
        check: false,
        reward: 250,
        link: '',
        condition: '{"stone":500}',
        command: 'game',
      },
      {
        image: 'stone-0',
        code: 'game.resource',
        check: false,
        reward: 500,
        link: '',
        condition: '{"stone":1000}',
        command: 'game',
      },
      {
        image: 'stone-1',
        code: 'game.resource',
        check: false,
        reward: 1000,
        link: '',
        condition: '{"stone":2500}',
        command: 'game',
      },
      {
        image: 'stone-2',
        code: 'game.resource',
        check: false,
        reward: 2500,
        link: '',
        condition: '{"stone":5000}',
        command: 'game',
      },
      {
        image: 'stone-3',
        code: 'game.resource',
        check: false,
        reward: 15000,
        link: '',
        condition: '{"stone":50000}',
        command: 'game',
      },
    ],
  });

  // Create people types
  await prisma.peopleTypes.createMany({
    data: [
      {
        name: 'unemployed',
        type: false,
        attack: 0,
        defense: 0,
        time: 0,
        speed: 0,
        food: 1,
      },
      {
        name: 'worker',
        type: false,
        attack: 0,
        defense: 2,
        time: 0,
        speed: 0,
        food: 1,
      },
      {
        name: 'settler',
        type: false,
        attack: 0,
        defense: 0,
        time: 43200,
        speed: 1,
        food: 1,
      },
      {
        name: 'scout',
        type: true,
        attack: 20,
        defense: 10,
        time: 240,
        speed: 4,
        food: 1,
      },
      {
        name: 'archer',
        type: true,
        attack: 70,
        defense: 15,
        time: 360,
        speed: 4,
        food: 1,
      },
      {
        name: 'swordsman',
        type: true,
        attack: 60,
        defense: 40,
        time: 360,
        speed: 2,
        food: 1,
      },
      {
        name: 'axeman',
        type: true,
        attack: 65,
        defense: 35,
        time: 480,
        speed: 2,
        food: 1,
      },
      {
        name: 'spearman',
        type: true,
        attack: 20,
        defense: 60,
        time: 480,
        speed: 1,
        food: 1,
      },
      {
        name: 'cavalry',
        type: true,
        attack: 80,
        defense: 50,
        time: 720,
        speed: 6,
        food: 2,
      },
      {
        name: 'heavy cavalry',
        type: true,
        attack: 90,
        defense: 60,
        time: 1200,
        speed: 5,
        food: 2,
      },
    ],
  });

  // Create building types
  await prisma.buildingTypes.createMany({
    data: [
      {
        name: 'palace',
        time: 900,
      },
      {
        name: 'farm',
        time: 650,
      },
      {
        name: 'barracks',
        time: 650,
      },
      {
        name: 'granary',
        time: 900,
      },
      {
        name: 'sawmill',
        time: 650,
      },
      {
        name: 'blacksmith',
        time: 1020,
      },
      {
        name: 'embassy',
        time: 1200,
      },
      {
        name: 'bakery',
        time: 850,
      },
      {
        name: 'fortress',
        time: 1020,
      },
      {
        name: 'walls',
        time: 43200,
      },
      {
        name: 'prison',
        time: 1020,
      },
      {
        name: 'mine',
        time: 900,
      },
    ],
  });

  // Create people requirements
  await prisma.peopleReqs.createMany({
    data: [
      //unemployed

      //worker

      //settler
      {
        value: 1000,
        type: 'coin',
        peopleTypesId: 3,
      },
      {
        value: 500,
        type: 'resource',
        peopleTypesId: 3,
        resourceTypesId: 1,
      },
      {
        value: 500,
        type: 'resource',
        peopleTypesId: 3,
        resourceTypesId: 2,
      },
      {
        value: 250,
        type: 'resource',
        peopleTypesId: 3,
        resourceTypesId: 3,
      },
      {
        value: 1000,
        type: 'resource',
        peopleTypesId: 3,
        resourceTypesId: 4,
      },

      //scout
      {
        value: 50,
        type: 'coin',
        peopleTypesId: 4,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 4,
        resourceTypesId: 4,
      },

      //archer
      {
        value: 75,
        type: 'coin',
        peopleTypesId: 5,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 5,
        resourceTypesId: 1,
      },
      {
        value: 5,
        type: 'resource',
        peopleTypesId: 5,
        resourceTypesId: 3,
      },
      {
        value: 75,
        type: 'resource',
        peopleTypesId: 5,
        resourceTypesId: 4,
      },
      {
        value: 3, //min level
        type: 'building',
        peopleTypesId: 5,
        buildingTypesId: 3, //for barracks
      },

      //swordsman
      {
        value: 110,
        type: 'coin',
        peopleTypesId: 6,
      },
      {
        value: 15,
        type: 'resource',
        peopleTypesId: 6,
        resourceTypesId: 3,
      },
      {
        value: 60,
        type: 'resource',
        peopleTypesId: 6,
        resourceTypesId: 4,
      },
      {
        value: 3, //min level
        type: 'building',
        peopleTypesId: 6,
        buildingTypesId: 3, //for barracks
      },

      //axe man
      {
        value: 120,
        type: 'coin',
        peopleTypesId: 7,
      },
      {
        value: 12,
        type: 'resource',
        peopleTypesId: 7,
        resourceTypesId: 3,
      },
      {
        value: 60,
        type: 'resource',
        peopleTypesId: 7,
        resourceTypesId: 4,
      },
      {
        value: 3, //min level
        type: 'building',
        peopleTypesId: 7,
        buildingTypesId: 3, //for barracks
      },

      //heavy axe man
      {
        value: 160,
        type: 'coin',
        peopleTypesId: 8,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 8,
        resourceTypesId: 1,
      },
      {
        value: 75,
        type: 'resource',
        peopleTypesId: 8,
        resourceTypesId: 3,
      },
      {
        value: 70,
        type: 'resource',
        peopleTypesId: 8,
        resourceTypesId: 4,
      },
      {
        value: 5, //min level
        type: 'building',
        peopleTypesId: 8,
        buildingTypesId: 3, //for barracks
      },

      //cavalry
      {
        value: 140,
        type: 'coin',
        peopleTypesId: 9,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 9,
        resourceTypesId: 1,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 9,
        resourceTypesId: 2,
      },
      {
        value: 75,
        type: 'resource',
        peopleTypesId: 9,
        resourceTypesId: 3,
      },
      {
        value: 90,
        type: 'resource',
        peopleTypesId: 9,
        resourceTypesId: 4,
      },
      {
        value: 5, //min level
        type: 'building',
        peopleTypesId: 9,
        buildingTypesId: 3, //for barracks
      },

      //heavy cavalry
      {
        value: 160,
        type: 'coin',
        peopleTypesId: 10,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 10,
        resourceTypesId: 1,
      },
      {
        value: 50,
        type: 'resource',
        peopleTypesId: 10,
        resourceTypesId: 2,
      },
      {
        value: 90,
        type: 'resource',
        peopleTypesId: 10,
        resourceTypesId: 3,
      },
      {
        value: 90,
        type: 'resource',
        peopleTypesId: 10,
        resourceTypesId: 4,
      },
      {
        value: 8, //min level
        type: 'building',
        peopleTypesId: 10,
        buildingTypesId: 3, //for barracks
      },
    ],
  });

  // Create building requirements
  await prisma.buildingReqs.createMany({
    data: [
      //palace
      {
        value: 250,
        type: 'coin',
        buildingTypesId: 1,
      },
      {
        value: 400,
        type: 'resource',
        buildingTypesId: 1,
        resourceTypesId: 1,
      },
      {
        value: 300,
        type: 'resource',
        buildingTypesId: 1,
        resourceTypesId: 2,
      },
      {
        value: 120,
        type: 'resource',
        buildingTypesId: 1,
        resourceTypesId: 3,
      },
      {
        value: 300,
        type: 'resource',
        buildingTypesId: 1,
        resourceTypesId: 4,
      },
      {
        value: 5,
        type: 'people',
        buildingTypesId: 1,
        peopleTypesId: 1,
      },

      //farm
      {
        value: 150,
        type: 'coin',
        buildingTypesId: 2,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 2,
        resourceTypesId: 1,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 2,
        resourceTypesId: 2,
      },
      {
        value: 50,
        type: 'resource',
        buildingTypesId: 2,
        resourceTypesId: 3,
      },
      {
        value: 175,
        type: 'resource',
        buildingTypesId: 2,
        resourceTypesId: 4,
      },
      {
        value: 5,
        type: 'people',
        buildingTypesId: 2,
        peopleTypesId: 1,
      },

      //barracks
      {
        value: 200,
        type: 'coin',
        buildingTypesId: 3,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 3,
        resourceTypesId: 1,
      },
      {
        value: 250,
        type: 'resource',
        buildingTypesId: 3,
        resourceTypesId: 2,
      },
      {
        value: 200,
        type: 'resource',
        buildingTypesId: 3,
        resourceTypesId: 3,
      },
      {
        value: 250,
        type: 'resource',
        buildingTypesId: 3,
        resourceTypesId: 4,
      },
      {
        value: 1,
        type: 'people',
        buildingTypesId: 3,
        peopleTypesId: 1,
      },

      //granary
      {
        value: 750,
        type: 'coin',
        buildingTypesId: 4,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 4,
        resourceTypesId: 1,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 4,
        resourceTypesId: 2,
      },
      {
        value: 75,
        type: 'resource',
        buildingTypesId: 4,
        resourceTypesId: 3,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 4,
        resourceTypesId: 4,
      },
      {
        value: 1,
        type: 'people',
        buildingTypesId: 4,
        peopleTypesId: 1,
      },

      //Sawmill
      {
        value: 275,
        type: 'coin',
        buildingTypesId: 5,
      },
      {
        value: 275,
        type: 'resource',
        buildingTypesId: 5,
        resourceTypesId: 1,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 5,
        resourceTypesId: 2,
      },
      {
        value: 80,
        type: 'resource',
        buildingTypesId: 5,
        resourceTypesId: 3,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 5,
        resourceTypesId: 4,
      },
      {
        value: 1,
        type: 'people',
        buildingTypesId: 5,
        peopleTypesId: 1,
      },

      //Blacksmith
      {
        value: 350,
        type: 'coin',
        buildingTypesId: 6,
      },
      {
        value: 150,
        type: 'resource',
        buildingTypesId: 6,
        resourceTypesId: 1,
      },
      {
        value: 200,
        type: 'resource',
        buildingTypesId: 6,
        resourceTypesId: 2,
      },
      {
        value: 250,
        type: 'resource',
        buildingTypesId: 6,
        resourceTypesId: 3,
      },
      {
        value: 200,
        type: 'resource',
        buildingTypesId: 6,
        resourceTypesId: 4,
      },
      {
        value: 1,
        type: 'people',
        buildingTypesId: 6,
        peopleTypesId: 1,
      },

      //Embassy
      {
        value: 200,
        type: 'coin',
        buildingTypesId: 7,
      },
      {
        value: 200,
        type: 'resource',
        buildingTypesId: 7,
        resourceTypesId: 1,
      },
      {
        value: 350,
        type: 'resource',
        buildingTypesId: 7,
        resourceTypesId: 2,
      },
      {
        value: 75,
        type: 'resource',
        buildingTypesId: 7,
        resourceTypesId: 3,
      },
      {
        value: 350,
        type: 'resource',
        buildingTypesId: 7,
        resourceTypesId: 4,
      },
      {
        value: 5,
        type: 'people',
        buildingTypesId: 7,
        peopleTypesId: 1,
      },

      //Bakery
      {
        value: 150,
        type: 'coin',
        buildingTypesId: 8,
      },
      {
        value: 300,
        type: 'resource',
        buildingTypesId: 8,
        resourceTypesId: 1,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 8,
        resourceTypesId: 2,
      },
      {
        value: 75,
        type: 'resource',
        buildingTypesId: 8,
        resourceTypesId: 3,
      },
      {
        value: 500,
        type: 'resource',
        buildingTypesId: 8,
        resourceTypesId: 4,
      },
      {
        value: 3,
        type: 'people',
        buildingTypesId: 8,
        peopleTypesId: 1,
      },

      //fortress
      {
        value: 500,
        type: 'coin',
        buildingTypesId: 9,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 9,
        resourceTypesId: 1,
      },
      {
        value: 750,
        type: 'resource',
        buildingTypesId: 9,
        resourceTypesId: 2,
      },
      {
        value: 75,
        type: 'resource',
        buildingTypesId: 9,
        resourceTypesId: 3,
      },
      {
        value: 250,
        type: 'resource',
        buildingTypesId: 9,
        resourceTypesId: 4,
      },
      {
        value: 10,
        type: 'people',
        buildingTypesId: 9,
        peopleTypesId: 6,
      },

      //Walls
      {
        value: 1500,
        type: 'coin',
        buildingTypesId: 10,
      },
      {
        value: 500,
        type: 'resource',
        buildingTypesId: 10,
        resourceTypesId: 1,
      },
      {
        value: 2000,
        type: 'resource',
        buildingTypesId: 10,
        resourceTypesId: 2,
      },
      {
        value: 1000,
        type: 'resource',
        buildingTypesId: 10,
        resourceTypesId: 3,
      },
      {
        value: 5000,
        type: 'resource',
        buildingTypesId: 10,
        resourceTypesId: 4,
      },
      {
        value: 10,
        type: 'people',
        buildingTypesId: 10,
        peopleTypesId: 5,
      },

      //prison
      {
        value: 350,
        type: 'coin',
        buildingTypesId: 11,
      },
      {
        value: 500,
        type: 'resource',
        buildingTypesId: 11,
        resourceTypesId: 1,
      },
      {
        value: 100,
        type: 'resource',
        buildingTypesId: 11,
        resourceTypesId: 2,
      },
      {
        value: 50,
        type: 'resource',
        buildingTypesId: 11,
        resourceTypesId: 3,
      },
      {
        value: 500,
        type: 'resource',
        buildingTypesId: 11,
        resourceTypesId: 4,
      },
      {
        value: 3,
        type: 'people',
        buildingTypesId: 11,
        peopleTypesId: 4,
      },

      //mine
      {
        value: 100,
        type: 'coin',
        buildingTypesId: 12,
      },
      {
        value: 750,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 1,
      },
      {
        value: 750,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 2,
      },
      {
        value: 400,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 3,
      },
      {
        value: 350,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 4,
      },
      {
        value: 5,
        type: 'people',
        buildingTypesId: 12,
        peopleTypesId: 1,
      },
    ],
  });

  // Create building gifts
  await prisma.buildingGifts.createMany({
    data: [
      //palace
      {
        value: 12,
        type: 'coin',
        buildingTypesId: 1,
      },
      {
        value: 10,
        type: 'people',
        buildingTypesId: 1,
        peopleTypesId: 1,
      },
      {
        value: 35,
        type: 'maxPeople',
        buildingTypesId: 1,
      },

      //farm
      {
        value: 2,
        type: 'coin',
        buildingTypesId: 2,
      },
      {
        value: 25,
        type: 'resource',
        buildingTypesId: 2,
        resourceTypesId: 4,
      },

      //Barracks
      {
        value: 2,
        type: 'coin',
        buildingTypesId: 3,
      },
      {
        value: 10,
        type: 'defense',
        buildingTypesId: 3,
      },

      // Granary
      {
        value: 3,
        type: 'coin',
        buildingTypesId: 4,
      },
      {
        value: 5,
        type: 'defense',
        buildingTypesId: 4,
      },
      {
        value: 500,
        type: 'maxResource',
        buildingTypesId: 4,
        resourceTypesId: 1,
      },
      {
        value: 350,
        type: 'maxResource',
        buildingTypesId: 4,
        resourceTypesId: 2,
      },
      {
        value: 350,
        type: 'maxResource',
        buildingTypesId: 4,
        resourceTypesId: 3,
      },
      {
        value: 500,
        type: 'maxResource',
        buildingTypesId: 4,
        resourceTypesId: 4,
      },

      // Sawmill
      {
        value: 5,
        type: 'coin',
        buildingTypesId: 5,
      },
      {
        value: 40,
        type: 'resource',
        buildingTypesId: 5,
        resourceTypesId: 1,
      },

      // Blacksmith
      {
        value: 7,
        type: 'coin',
        buildingTypesId: 6,
      },
      {
        value: 3,
        type: 'resource',
        buildingTypesId: 6,
        resourceTypesId: 3,
      },

      // Embassy
      {
        value: 8,
        type: 'coin',
        buildingTypesId: 7,
      },
      {
        value: 5,
        type: 'people',
        buildingTypesId: 7,
        peopleTypesId: 1,
      },

      // Bakery
      {
        value: 5,
        type: 'coin',
        buildingTypesId: 8,
      },
      {
        value: 50,
        type: 'resource',
        buildingTypesId: 8,
        resourceTypesId: 4,
      },

      // fortress
      {
        value: 125,
        type: 'defense',
        buildingTypesId: 9, //without ref means defense
      },

      // Walls
      {
        value: 275,
        type: 'defense',
        buildingTypesId: 10, //without ref means defense
      },

      // prison
      {
        value: 3,
        type: 'traps',
        buildingTypesId: 11, //without ref means trap
      },

      // mine
      {
        value: 8,
        type: 'coin',
        buildingTypesId: 6,
      },
      {
        value: 10,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 2,
      },
      {
        value: 7,
        type: 'resource',
        buildingTypesId: 12,
        resourceTypesId: 3,
      },
    ],
  });

  // Create maps
  await prisma.maps.createMany({
    data: [
      {
        title: 'Map 1',
        active: true,
        nextCoordinate: '0,0',
        radius: 1,
        maxRadius: 400,
        createdAt: new Date(Date.now()),
      },
    ],
  });

  await prisma.mapTileUpgradeBenefits.createMany({
    data: [
      {
        name: 'agriculture',
        factor: 5,
        price: 1500,
        time: 10800, //3h
        defense: 0,
      },
      {
        name: 'fishing',
        factor: 3,
        price: 2000,
        time: 10800, //3h
        defense: 0,
      },
      {
        name: 'mining',
        factor: 2,
        price: 1500,
        time: 10800, //3h
        defense: 0,
      },
      {
        name: 'forestry',
        factor: 2,
        price: 1500,
        time: 10800, //3h
        defense: 0,
      },
      {
        name: 'outpost_1',
        factor: 1,
        price: 2000,
        time: 10800, //3h
        defense: 150,
      },
      {
        name: 'outpost_2', //strongHold level 1
        factor: 1,
        price: 10000,
        time: 10800, //3h
        defense: 350,
      },
      {
        name: 'outpost_3', //strongHold level 2
        factor: 1,
        price: 20000,
        time: 10800, //3h
        defense: 500,
      },
      {
        name: 'outpost_4', //strongHold level 3
        factor: 1,
        price: 30000,
        time: 10800, //3h
        defense: 1000,
      },
    ],
  });

  console.log('✅✅✅✅✅✅✅✅✅✅✅');
  console.log('Data successfully added');
  console.log('✅✅✅✅✅✅✅✅✅✅✅');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
