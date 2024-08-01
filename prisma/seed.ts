import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const isDevelopment = true;

async function main() {
  // Create users
  if (isDevelopment)
    await prisma.users.createMany({
      data: [
        {
          telegramId: 5614989432,
          telegramQueryId: '987654321',
          name: 'Amin',
          username: 'balrug',
          password: '123',
          coordinate: '1,1',
        },
        {
          telegramId: 123456789,
          telegramQueryId: '987654321',
          name: 'John Doe',
          username: 'johndoe',
          password: '123',
          coordinate: '1,1',
        },
        {
          telegramId: 191993734,
          telegramQueryId: '384958272',
          name: 'Jane Smith',
          username: 'janesmith',
          password: '123',
          coordinate: '6,6',
        },
        {
          telegramId: 951393734,
          telegramQueryId: '384958272',
          name: 'Jane Smith',
          username: 'janesmith',
          password: '123',
          coordinate: '6,6',
        },
      ],
    });

  const users = isDevelopment ? await prisma.users.findMany() : [];

  // Create user config
  if (isDevelopment)
    await prisma.usersConfig.createMany({
      data: [
        {
          prefix: 'overlord',
          image: 'w-5.png',
          level: 5,
          lang: 'en',
          usersId: users[0].id,
        },
        {
          prefix: 'king',
          image: 'w-5.png',
          level: 2,
          lang: 'en',
          usersId: users[1].id,
        },
        {
          prefix: 'king',
          image: 'w-5.png',
          level: 3,
          lang: 'en',
          usersId: users[2].id,
        },
        {
          prefix: 'king',
          image: 'w-5.png',
          level: 4,
          lang: 'en',
          usersId: users[3].id,
        },
      ],
    });

  // Create user scores
  if (isDevelopment)
    await prisma.scores.createMany({
      data: [
        {
          rank: 10000,
          attack: 1,
          defense: 1,
          usersId: users[0].id,
        },
        {
          rank: 10000,
          attack: 1,
          defense: 1,
          usersId: users[1].id,
        },
        {
          rank: 10000,
          attack: 1,
          defense: 1,
          usersId: users[2].id,
        },
        {
          rank: 10000,
          attack: 1,
          defense: 1,
          usersId: users[3].id,
        },
      ],
    });

  // Create friends
  if (isDevelopment)
    await prisma.friends.createMany({
      data: [
        {
          rate: 4,
          usersId: users[1].id,
          refUsersId: users[0].id,
        },
        {
          rate: 3,
          usersId: users[2].id,
          refUsersId: users[0].id,
        },
      ],
    });

  // Create resource types
  await prisma.resourceTypes.createMany({
    data: [
      {
        name: 'coin',
      },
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
      {
        title: 'Complete Tutorial',
        description: 'Finish the in-game tutorial',
        value: '100',
        link: '',
        time: new Date(),
        command: 'inner',
      },
      {
        title: 'Collect 100 Wood',
        description: 'Gather 100 units of wood resource',
        value: '50',
        link: '',
        time: new Date(),
        command: 'inner',
      },
      {
        title: 'Follow our X channel',
        description: 'Gather 100 units of wood resource',
        value: '',
        link: 'https://example.com/collect-wood',
        time: new Date(),
        command: 'outer',
      },
    ],
  });

  // Create villages
  if (isDevelopment)
    await prisma.villages.createMany({
      data: [
        {
          title: 'Village 1',
          level: 5,
          defense: 0,
          traps: 5,
          coordinate: '1,1',
          usersId: users[0].id,
        },
        {
          title: 'Village 2',
          level: 2,
          defense: 0,
          traps: 5,
          coordinate: '2,3',
          usersId: users[0].id,
        },
        {
          title: 'Village 3',
          level: 2,
          defense: 0,
          traps: 5,
          coordinate: '-2,1',
          usersId: users[0].id,
        },
        {
          title: 'Village 4',
          level: 2,
          defense: 0,
          traps: 5,
          coordinate: '6,6',
          usersId: users[1].id,
        },
        {
          title: 'Village 5',
          level: 2,
          defense: 0,
          traps: 5,
          coordinate: '2,8',
          usersId: users[2].id,
        },
      ],
    });

  // Create people types
  await prisma.peopleTypes.createMany({
    data: [
      {
        name: 'worker',
        type: false,
        factor: 1,
        attack: 0,
        defense: 2,
        time: 0,
        speed: 0,
        food: 1,
      },
      {
        name: 'settler',
        type: false,
        factor: 2.25,
        attack: 0,
        defense: 0,
        time: 86400,
        speed: 1,
        food: 1,
      },
      {
        name: 'scout',
        type: true,
        factor: 1,
        attack: 40,
        defense: 10,
        time: 120,
        speed: 2,
        food: 1,
      },
      {
        name: 'swordsman',
        type: true,
        factor: 1,
        attack: 60,
        defense: 40,
        time: 180,
        speed: 1,
        food: 1,
      },
      {
        name: 'axeman',
        type: true,
        factor: 1,
        attack: 65,
        defense: 35,
        time: 180,
        speed: 1,
        food: 1,
      },
      {
        name: 'archer',
        type: true,
        factor: 1,
        attack: 70,
        defense: 15,
        time: 180,
        speed: 2,
        food: 1,
      },
      {
        name: 'cavalry',
        type: true,
        factor: 1,
        attack: 80,
        defense: 60,
        time: 600,
        speed: 4,
        food: 2,
      },
      {
        name: 'heavy cavalry',
        type: true,
        factor: 1,
        attack: 90,
        defense: 70,
        time: 1200,
        speed: 3,
        food: 2,
      },
      {
        name: 'unemployed',
        type: false,
        factor: 1,
        attack: 0,
        defense: 0,
        time: 0,
        speed: 0,
        food: 1,
      },
    ],
  });

  // Create people
  if (isDevelopment) {
    const villages = await prisma.villages.findMany();
    const peopleTypes = await prisma.peopleTypes.findMany();
    const people = villages.flatMap((v) => {
      return peopleTypes.map((t) => {
        return {
          amount: 100,
          block: 0,
          rate: 10,
          peopleTypesId: t.id,
          villageId: v.id,
        };
      });
    });

    await prisma.people.createMany({
      data: people.flat(),
    });
  }

  // Create people requirements
  await prisma.peopleReqs.createMany({
    data: [
      //worker
      {
        value: 0,
        peopleTypesId: 1,
        resourceTypesId: 1,
      },
      {
        value: 0,
        peopleTypesId: 1,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 1,
        resourceTypesId: 3,
      },
      {
        value: 0,
        peopleTypesId: 1,
        resourceTypesId: 4,
      },
      {
        value: 0,
        peopleTypesId: 1,
        resourceTypesId: 5,
      },

      //settler
      {
        value: 1000,
        peopleTypesId: 2,
        resourceTypesId: 1,
      },
      {
        value: 500,
        peopleTypesId: 2,
        resourceTypesId: 2,
      },
      {
        value: 500,
        peopleTypesId: 2,
        resourceTypesId: 3,
      },
      {
        value: 250,
        peopleTypesId: 2,
        resourceTypesId: 4,
      },
      {
        value: 1000,
        peopleTypesId: 2,
        resourceTypesId: 5,
      },

      //scout
      {
        value: 50,
        peopleTypesId: 3,
        resourceTypesId: 1,
      },
      {
        value: 0,
        peopleTypesId: 3,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 3,
        resourceTypesId: 3,
      },
      {
        value: 0,
        peopleTypesId: 3,
        resourceTypesId: 4,
      },
      {
        value: 50,
        peopleTypesId: 3,
        resourceTypesId: 5,
      },

      //swordsman
      {
        value: 110,
        peopleTypesId: 4,
        resourceTypesId: 1,
      },
      {
        value: 0,
        peopleTypesId: 4,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 4,
        resourceTypesId: 3,
      },
      {
        value: 15,
        peopleTypesId: 4,
        resourceTypesId: 4,
      },
      {
        value: 60,
        peopleTypesId: 4,
        resourceTypesId: 5,
      },

      //axe man
      {
        value: 120,
        peopleTypesId: 5,
        resourceTypesId: 1,
      },
      {
        value: 0,
        peopleTypesId: 5,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 5,
        resourceTypesId: 3,
      },
      {
        value: 12,
        peopleTypesId: 5,
        resourceTypesId: 4,
      },
      {
        value: 60,
        peopleTypesId: 5,
        resourceTypesId: 5,
      },

      //archer
      {
        value: 75,
        peopleTypesId: 6,
        resourceTypesId: 1,
      },
      {
        value: 50,
        peopleTypesId: 6,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 6,
        resourceTypesId: 3,
      },
      {
        value: 5,
        peopleTypesId: 6,
        resourceTypesId: 4,
      },
      {
        value: 75,
        peopleTypesId: 6,
        resourceTypesId: 5,
      },

      //cavalry
      {
        value: 140,
        peopleTypesId: 7,
        resourceTypesId: 1,
      },
      {
        value: 50,
        peopleTypesId: 7,
        resourceTypesId: 2,
      },
      {
        value: 50,
        peopleTypesId: 7,
        resourceTypesId: 3,
      },
      {
        value: 75,
        peopleTypesId: 7,
        resourceTypesId: 4,
      },
      {
        value: 90,
        peopleTypesId: 7,
        resourceTypesId: 5,
      },

      //heavy cavalry
      {
        value: 160,
        peopleTypesId: 8,
        resourceTypesId: 1,
      },
      {
        value: 50,
        peopleTypesId: 8,
        resourceTypesId: 2,
      },
      {
        value: 50,
        peopleTypesId: 8,
        resourceTypesId: 3,
      },
      {
        value: 90,
        peopleTypesId: 8,
        resourceTypesId: 4,
      },
      {
        value: 90,
        peopleTypesId: 8,
        resourceTypesId: 5,
      },

      //unemployed
      {
        value: 0,
        peopleTypesId: 9,
        resourceTypesId: 1,
      },
      {
        value: 0,
        peopleTypesId: 9,
        resourceTypesId: 2,
      },
      {
        value: 0,
        peopleTypesId: 9,
        resourceTypesId: 3,
      },
      {
        value: 0,
        peopleTypesId: 9,
        resourceTypesId: 4,
      },
      {
        value: 0,
        peopleTypesId: 9,
        resourceTypesId: 5,
      },
    ],
  });

  // Create building types
  await prisma.buildingTypes.createMany({
    data: [
      {
        name: 'Palace',
        factor: 2.25,
        time: 600,
      },
      {
        name: 'Farm',
        factor: 1.75,
        time: 450,
      },
      {
        name: 'Barracks',
        factor: 2,
        time: 450,
      },
      {
        name: 'Granary',
        factor: 2.5,
        time: 600,
      },
      {
        name: 'Sawmill',
        factor: 1.75,
        time: 450,
      },
      {
        name: 'Blacksmith',
        factor: 2.25,
        time: 500,
      },
      {
        name: 'Embassy',
        factor: 2.25,
        time: 600,
      },
      {
        name: 'Bakery',
        factor: 2.5,
        time: 450,
      },
      {
        name: 'Defense castle',
        factor: 2.25,
        time: 500,
      },
      {
        name: 'Walls',
        factor: 1.5,
        time: 43200,
      },
    ],
  });

  // Create buildings for each user's village
  if (isDevelopment) {
    const villages = await prisma.villages.findMany();
    const buildingTypes = await prisma.buildingTypes.findMany();
    const buildings = villages.flatMap((v) => {
      return buildingTypes.map((t) => {
        return {
          mode: false,
          level: 1,
          buildingTypeId: t.id,
          villageId: v.id,
        };
      });
    });

    await prisma.buildings.createMany({
      data: buildings.flat(),
    });
  }

  // Create building requirements
  await prisma.buildingReqs.createMany({
    data: [
      //palace
      {
        value: 250,
        buildingTypesId: 1,
        resourceTypesId: 1,
      },
      {
        value: 400,
        buildingTypesId: 1,
        resourceTypesId: 2,
      },
      {
        value: 300,
        buildingTypesId: 1,
        resourceTypesId: 3,
      },
      {
        value: 120,
        buildingTypesId: 1,
        resourceTypesId: 4,
      },
      {
        value: 300,
        buildingTypesId: 1,
        resourceTypesId: 5,
      },
      {
        value: 10,
        buildingTypesId: 1,
        peopleTypesId: 9,
      },

      //farm
      {
        value: 150,
        buildingTypesId: 2,
        resourceTypesId: 1,
      },
      {
        value: 150,
        buildingTypesId: 2,
        resourceTypesId: 2,
      },
      {
        value: 100,
        buildingTypesId: 2,
        resourceTypesId: 3,
      },
      {
        value: 50,
        buildingTypesId: 2,
        resourceTypesId: 4,
      },
      {
        value: 175,
        buildingTypesId: 2,
        resourceTypesId: 5,
      },
      {
        value: 5,
        buildingTypesId: 2,
        peopleTypesId: 9,
      },

      //barracks
      {
        value: 200,
        buildingTypesId: 3,
        resourceTypesId: 1,
      },
      {
        value: 100,
        buildingTypesId: 3,
        resourceTypesId: 2,
      },
      {
        value: 250,
        buildingTypesId: 3,
        resourceTypesId: 3,
      },
      {
        value: 200,
        buildingTypesId: 3,
        resourceTypesId: 4,
      },
      {
        value: 250,
        buildingTypesId: 3,
        resourceTypesId: 5,
      },

      //granary
      {
        value: 450,
        buildingTypesId: 4,
        resourceTypesId: 1,
      },
      {
        value: 250,
        buildingTypesId: 4,
        resourceTypesId: 2,
      },
      {
        value: 300,
        buildingTypesId: 4,
        resourceTypesId: 3,
      },
      {
        value: 75,
        buildingTypesId: 4,
        resourceTypesId: 4,
      },
      {
        value: 200,
        buildingTypesId: 4,
        resourceTypesId: 5,
      },

      //Sawmill
      {
        value: 275,
        buildingTypesId: 5,
        resourceTypesId: 1,
      },
      {
        value: 275,
        buildingTypesId: 5,
        resourceTypesId: 2,
      },
      {
        value: 100,
        buildingTypesId: 5,
        resourceTypesId: 3,
      },
      {
        value: 80,
        buildingTypesId: 5,
        resourceTypesId: 4,
      },
      {
        value: 150,
        buildingTypesId: 5,
        resourceTypesId: 5,
      },

      //Blacksmith
      {
        value: 350,
        buildingTypesId: 6,
        resourceTypesId: 1,
      },
      {
        value: 150,
        buildingTypesId: 6,
        resourceTypesId: 2,
      },
      {
        value: 200,
        buildingTypesId: 6,
        resourceTypesId: 3,
      },
      {
        value: 250,
        buildingTypesId: 6,
        resourceTypesId: 4,
      },
      {
        value: 200,
        buildingTypesId: 6,
        resourceTypesId: 5,
      },

      //Embassy
      {
        value: 200,
        buildingTypesId: 7,
        resourceTypesId: 1,
      },
      {
        value: 200,
        buildingTypesId: 7,
        resourceTypesId: 2,
      },
      {
        value: 350,
        buildingTypesId: 7,
        resourceTypesId: 3,
      },
      {
        value: 75,
        buildingTypesId: 7,
        resourceTypesId: 4,
      },
      {
        value: 350,
        buildingTypesId: 7,
        resourceTypesId: 5,
      },
      {
        value: 5,
        buildingTypesId: 7,
        peopleTypesId: 9,
      },

      //Bakery
      {
        value: 150,
        buildingTypesId: 8,
        resourceTypesId: 1,
      },
      {
        value: 300,
        buildingTypesId: 8,
        resourceTypesId: 2,
      },
      {
        value: 100,
        buildingTypesId: 8,
        resourceTypesId: 3,
      },
      {
        value: 75,
        buildingTypesId: 8,
        resourceTypesId: 4,
      },
      {
        value: 500,
        buildingTypesId: 8,
        resourceTypesId: 5,
      },
      {
        value: 3,
        buildingTypesId: 8,
        peopleTypesId: 9,
      },

      //Defense castle
      {
        value: 500,
        buildingTypesId: 9,
        resourceTypesId: 1,
      },
      {
        value: 100,
        buildingTypesId: 9,
        resourceTypesId: 2,
      },
      {
        value: 500,
        buildingTypesId: 9,
        resourceTypesId: 3,
      },
      {
        value: 75,
        buildingTypesId: 9,
        resourceTypesId: 4,
      },
      {
        value: 250,
        buildingTypesId: 9,
        resourceTypesId: 5,
      },
      {
        value: 10,
        buildingTypesId: 9,
        peopleTypesId: 4,
      },

      //Walls
      {
        value: 1500,
        buildingTypesId: 10,
        resourceTypesId: 1,
      },
      {
        value: 500,
        buildingTypesId: 10,
        resourceTypesId: 2,
      },
      {
        value: 2000,
        buildingTypesId: 10,
        resourceTypesId: 3,
      },
      {
        value: 1000,
        buildingTypesId: 10,
        resourceTypesId: 4,
      },
      {
        value: 5000,
        buildingTypesId: 10,
        resourceTypesId: 5,
      },
      {
        value: 25,
        buildingTypesId: 10,
        peopleTypesId: 6,
      },
    ],
  });

  // Create building gifts
  await prisma.buildingGifts.createMany({
    data: [
      //palace
      {
        value: 12,
        buildingTypesId: 1,
        resourceTypesId: 1,
      },
      {
        value: 10,
        buildingTypesId: 1,
        peopleTypesId: 9,
      },

      //farm
      {
        value: 2,
        buildingTypesId: 2,
        resourceTypesId: 1,
      },
      {
        value: 25,
        buildingTypesId: 2,
        resourceTypesId: 5,
      },

      //Barracks
      {
        value: 8,
        buildingTypesId: 3,
        resourceTypesId: 1,
      },
      {
        value: 5,
        buildingTypesId: 3, //without ref means defense
      },

      // Granary
      {
        value: 2,
        buildingTypesId: 4,
        resourceTypesId: 1,
      },

      // Sawmill
      {
        value: 5,
        buildingTypesId: 5,
        resourceTypesId: 1,
      },
      {
        value: 40,
        buildingTypesId: 5,
        resourceTypesId: 2,
      },

      // Blacksmith
      {
        value: 7,
        buildingTypesId: 6,
        resourceTypesId: 1,
      },
      {
        value: 15,
        buildingTypesId: 6,
        resourceTypesId: 4,
      },

      // Embassy
      {
        value: 8,
        buildingTypesId: 7,
        resourceTypesId: 1,
      },
      {
        value: 5,
        buildingTypesId: 7,
        peopleTypesId: 9,
      },

      // Bakery
      {
        value: 5,
        buildingTypesId: 8,
        resourceTypesId: 1,
      },
      {
        value: 50,
        buildingTypesId: 8,
        resourceTypesId: 5,
      },

      // Defense castle
      {
        value: 125,
        buildingTypesId: 9, //without ref means defense
      },

      // Walls
      {
        value: 250,
        buildingTypesId: 10, //without ref means defense
      },
    ],
  });

  // Create maps
  await prisma.maps.createMany({
    data: [
      {
        title: 'World Map',
        createdAt: new Date(),
      },
    ],
  });

  // // Create map blocks
  // await prisma.mapBlocks.createMany({
  //   data: [
  //     {
  //       coordinate: '1,1',
  //       mapId: 1,
  //     },
  //     {
  //       coordinate: '2,2',
  //       mapId: 2,
  //     },
  //   ],
  // });

  // // Create map tiles
  // await prisma.mapTiles.createMany({
  //   data: [
  //     {
  //       coordinate: '1,1',
  //       mapBlockId: 1,
  //     },
  //     {
  //       coordinate: '2,2',
  //       mapBlockId: 2,
  //     },
  //   ],
  // });

  // // Create map tile resources
  // await prisma.mapTileResources.createMany({
  //   data: [
  //     {
  //       value: '{"wood": 100, "stone": 50}',
  //       resourceTypeId: 1,
  //       mapTileId: 1,
  //     },
  //     {
  //       value: '{"wood": 50, "stone": 100}',
  //       resourceTypeId: 2,
  //       mapTileId: 2,
  //     },
  //   ],
  // });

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
