import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Cron } from '@nestjs/schedule';
import { Prisma, Squad, SquadMember, SquadRequest, SquadRoles, UsersConfig } from '@prisma/client';
import { SquadList, SquadWithPolicies } from './models/squad.model';
import { Pagination } from 'src/shared/models/pagination.model';
import { GeneralService } from 'src/shared/services/general.service';

@Injectable()
export class SquadService {
  cacheTTL: number;
  cacheAdminTTL: number;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService
  ) {
    this.cacheTTL = +configService.get<string>('SQUAD_CACHE_TTL') || 30000;
    this.cacheAdminTTL = +configService.get<string>('SQUAD_ADMIN_CACHE_TTL') || 30000;
  }

  ////////////////////////////////////////////////////
  // Squad
  /**
   * using pagination
   */
  async findSquadList(pagination: Pagination, searchPhrase?: string): Promise<SquadList[]> {
    const offset = (pagination.page - 1) * pagination.limit;
    const squadCacheKey = `squad-list-${pagination.page}-${pagination.limit}-${searchPhrase || ''}`;

    //first cache
    let squads = await this.cacheManager.get<SquadList[]>(squadCacheKey);

    if (!squads) {
      const whereClause: Prisma.SquadWhereInput = searchPhrase
        ? {
            name: {
              //escape % and _ in searchPhrase for security
              contains: this.generalService.escapeSearchPhrase(searchPhrase),
              mode: 'insensitive',
            },
          }
        : {}; //empty filter if no search phrase is provided

      //fetch from db
      squads = await this.prisma.squad.findMany({
        where: whereClause,
        orderBy: {
          memberCount: 'desc',
        },
        skip: offset,
        take: pagination.limit,
      });

      //cache the result
      await this.cacheManager.set(squadCacheKey, squads, this.cacheAdminTTL);
    }

    return squads;
  }

  /**
   *
   */
  async find(squadId: number): Promise<SquadWithPolicies> {
    const squadCacheKey = `squad-${squadId}`;
    let squad = await this.cacheManager.get<SquadWithPolicies>(squadCacheKey);

    if (!squad) {
      squad = await this.prisma.squad.findUnique({
        where: { id: squadId },
        include: {
          SquadPolicy: true,
        },
      });
      await this.cacheManager.set(squadCacheKey, squad, this.cacheTTL);
    } else return squad;
  }

  /**
   *
   */
  async create(userConfigId: number, name: string) {
    return this.prisma.squad.create({
      data: {
        name,
        members: {
          create: {
            role: 'leader',
            userConfigId: userConfigId,
          },
        },
      },
    });
  }

  /**
   *
   */
  async delete(squadId: number) {
    // Delete the squad
    await this.prisma.squad.delete({
      where: {
        id: squadId,
      },
    });
    await this.prisma.squadMember.deleteMany({
      where: {
        id: squadId,
      },
    });
    await this.prisma.squadRequest.deleteMany({
      where: {
        id: squadId,
      },
    });
    await this.prisma.chatMessage.deleteMany({
      where: {
        id: squadId,
      },
    });
    await this.prisma.squadPolicy.deleteMany({
      where: {
        id: squadId,
      },
    });

    //remove from cache
    await this.cacheManager.del(`squad-${squadId}`);
  }

  ////////////////////////////////////////////////////
  /**
   * using pagination
   */
  async findSquadMemberList(squadId: number, pagination: Pagination): Promise<SquadMember[]> {
    const offset = (pagination.page - 1) * pagination.limit;
    const squadCacheKey = `squad-${squadId}-members-${pagination.page}-${pagination.limit}`;
    let members = await this.cacheManager.get<SquadMember[]>(squadCacheKey);

    if (!members) {
      //fetch from db
      members = await this.prisma.squadMember.findMany({
        where: { squadId: squadId },
        orderBy: {
          userConfigId: 'desc',
        },
        skip: offset,
        take: pagination.limit,
      });
      await this.cacheManager.set(squadCacheKey, members, this.cacheAdminTTL);
    } else return members;
  }

  /**
   *
   */
  async findSquadMember(squadId: number, userConfigId: number, roles: SquadRoles[] = []) {
    return this.prisma.squadMember.findFirst({
      where: {
        squadId: squadId,
        userConfigId,
        role:
          roles.length === 0
            ? undefined
            : roles.length === 1
              ? roles[0]
              : {
                  in: roles,
                },
      },
    });
  }

  ////////////////////////////////////////////////////
  // Squad requests
  /**
   *  get all squad requests without cache (for just admin)
   */
  async findSquadRequests(squadId: number): Promise<SquadRequest[]> {
    const key = `squad-req-${squadId}`;
    let requests = await this.cacheManager.get<SquadRequest[]>(key);
    if (requests) return requests;
    else {
      requests = await this.prisma.squadRequest.findMany({
        where: { squadId },
      });
      await this.cacheManager.set(key, requests, this.cacheAdminTTL);
      return requests;
    }
  }

  /**
   * only used for users trying to find new squad
   * without cache
   */
  async findUsersRequests(userConfigId: number) {
    return this.prisma.squadRequest.findMany({
      where: { requesterId: userConfigId },
    });
  }

  /**
   * Request to join a squad (private and public squads)
   */
  async requestToJoinSquad(
    reqUserConfigId: number,
    squad: SquadWithPolicies
  ): Promise<{ type: 'member' | 'request'; member?: SquadMember; request?: SquadRequest }> {
    //if the squat is not private, add the user to squad now
    if (!squad.private) {
      //update squad
      await this.prisma.squad.update({
        where: {
          id: squad.id,
        },
        data: { memberCount: { increment: 1 } },
      });

      //add member and return it
      return {
        type: 'member',
        member: await this.prisma.squadMember.create({
          data: {
            role: 'observer',
            squadId: squad.id,
            userConfigId: reqUserConfigId,
          },
        }),
      };
    }

    //create a squad request
    return {
      type: 'request',
      request: await this.prisma.squadRequest.create({
        data: {
          requesterId: reqUserConfigId,
          squadId: squad.id,
          status: 'pending',
        },
      }),
    };
  }

  /**
   * Approve or reject a squad request
   */
  async updateSquadRequest(requestId: number, status: 'approved' | 'rejected', role: SquadRoles) {
    const squadRequest = await this.prisma.squadRequest.findUnique({
      where: { id: requestId },
    });

    if (!squadRequest) {
      throw new NotFoundException('Squad request not found');
    }

    //update the request status
    if (status === 'approved') {
      //add the invitee to the squad
      await this.prisma.squadMember.create({
        data: {
          role: role,
          squadId: squadRequest.squadId,
          userConfigId: squadRequest.requesterId,
        },
      });
      //update squad
      await this.prisma.squad.update({
        where: {
          id: squadRequest.squadId,
        },
        data: { memberCount: { increment: 1 } },
      });

      await this.prisma.squadRequest.delete({
        where: { id: requestId },
      });
    } else {
      await this.prisma.squadRequest.update({
        where: { id: requestId },
        data: { status: 'rejected' },
      });
    }
  }

  async kickMemberFromSquad(userConfigId: number, squadId: number, memberId: number) {
    //check if the user is an admin of the squad
    const isAdmin = await this.prisma.squadMember.findFirst({
      where: {
        squadId,
        userConfigId: userConfigId,
        role: {
          in: ['leader', 'officer'], //check for either leader or officer
        },
      },
    });
    if (!isAdmin) {
      throw new BadRequestException('Only squad admins can delete the squad');
    }

    //remove member
    await this.prisma.squadMember.delete({
      where: {
        squadId,
        id: memberId,
      },
    });
    //update squad
    await this.prisma.squad.update({
      where: {
        id: squadId,
      },
      data: { memberCount: { decrement: 1 } },
    });
  }

  /**
   * Save a message in the squad's chatroom
   */
  async saveMessageToSquad(squadId: number, senderUserConfig: UsersConfig, message: string) {
    //check if the user is part of the squad
    const memberCacheKey = `squad-${squadId}-member-${senderUserConfig.id}`;
    let isMember = await this.cacheManager.get<boolean>(memberCacheKey);

    if (isMember === undefined) {
      const squadMember = await this.prisma.squadMember.findFirst({
        where: { squadId, userConfigId: senderUserConfig.id },
      });
      isMember = !!squadMember;
      await this.cacheManager.set(memberCacheKey, isMember, this.cacheTTL);
    }

    if (!isMember) {
      throw new BadRequestException('User is not a member of the squad');
    }

    // Save the message in the chat room
    const newMessage = await this.prisma.chatMessage.create({
      data: {
        squadId,
        profile: `${senderUserConfig.prefix},${senderUserConfig.name},${senderUserConfig.image},${senderUserConfig.color}`,
        senderId: senderUserConfig.id,
        message,
      },
    });

    // Invalidate the squad messages cache
    await this.cacheManager.del(`squad-${squadId}-messages`);

    return newMessage;
  }

  /**
   * Get squad messages
   */
  async getSquadMessages(squadId: number, memberId: number) {
    // Check if the user is part of the squad (cache membership check)
    const memberCacheKey = `squad-${squadId}-member-${memberId}`;
    let isMember = await this.cacheManager.get<boolean>(memberCacheKey);

    if (isMember === undefined) {
      const squadMember = await this.prisma.squadMember.findFirst({
        where: { squadId, userConfigId: memberId },
      });
      isMember = !!squadMember;
      await this.cacheManager.set(memberCacheKey, isMember, this.cacheTTL);
    }

    if (!isMember) {
      throw new BadRequestException('User is not a member of the squad');
    }

    // Cache the squad messages
    const messagesCacheKey = `squad-${squadId}-messages`;
    let messages = await this.cacheManager.get<any[]>(messagesCacheKey);

    if (!messages) {
      messages = await this.prisma.chatMessage.findMany({
        where: { squadId },
        orderBy: { createdAt: 'asc' },
        take: 100, // Limit to the latest 100 messages
      });
      await this.cacheManager.set(messagesCacheKey, messages, this.cacheTTL);
    }

    return messages;
  }

  /**
   * Cron job to delete squad chat messages and requests
   * every midnight for data older than 7 days
   */
  @Cron('0 0 * * *') // Runs at 00:00 every day
  async deleteOldSquadData_PeriodicJob() {
    const dateLimit = new Date();
    dateLimit.setDate(dateLimit.getDate() - 7);

    await this.prisma.chatMessage.deleteMany({
      where: {
        createdAt: { lt: dateLimit },
      },
    });

    await this.prisma.squadRequest.deleteMany({
      where: {
        createdAt: { lt: dateLimit },
      },
    });

    // Optional: Invalidate all squad messages and squad member caches
    await this.cacheManager.reset(); // Clears all cache
  }
}
