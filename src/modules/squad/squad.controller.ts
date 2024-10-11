import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { SquadService } from './squad.service';
import { CreateSquadMessage, GetSquadListDto, SquadList, SquadWithPolicies } from './models/squad.model';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Pagination } from 'src/shared/models/pagination.model';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';
import { Squad, SquadMember, SquadRequest, SquadRoles } from '@prisma/client';
import { UsersConfigService } from '../users/userConfig.service';

@ApiTags('resource')
@Controller('resource')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class SquadController {
  constructor(
    private readonly usersConfigService: UsersConfigService,
    private readonly squadService: SquadService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Find squads',
  })
  @Get()
  async getSquadList(@Body() body: Partial<GetSquadListDto>): Promise<SquadList[]> {
    return this.squadService.findSquadList(
      new Pagination({
        page: body.page,
      }),
      body.searchPhrase
    );
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Find specific squad',
  })
  @Get('/:squadId')
  async getSquadsWithMembers(@Param('squadId', new IsIntPipe()) squadId: number): Promise<SquadWithPolicies | null> {
    return this.squadService.find(+squadId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create new squad',
  })
  @Post('/:name')
  async createSquad(@UserPayload() user: IUserPayload, @Param('name') name: string): Promise<Squad> {
    return this.squadService.create(user.configId, name);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Remove existing squad',
  })
  @Delete('/:squadId')
  async removeSquad(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number
  ): Promise<void> {
    //check if the user is an admin of the squad
    const admin = await this.squadService.findSquadMember(+squadId, user.configId, ['leader']);

    if (!admin) {
      throw new BadRequestException('Only squad leader can delete the squad');
    }

    //check if the squad has members other than the admin
    const squad = await this.squadService.find(+squadId);

    if (!squad) {
      throw new BadRequestException('No squad found!');
    }

    if (squad.memberCount > 1) {
      throw new BadRequestException('Cannot delete a squad that has members.');
    }

    await this.squadService.delete(+squadId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'User: Get user squad requests',
  })
  @Get('/requests/user')
  async getUserSquadRequests(@UserPayload() user: IUserPayload): Promise<SquadRequest[]> {
    return this.squadService.findUsersRequests(user.configId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'User: Send request to join squad',
  })
  @Post('/requests/user/:squadId')
  async sendRequestSquad(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number
  ): Promise<{ type: 'member' | 'request'; member?: SquadMember; request?: SquadRequest }> {
    //check if the squad has members other than the admin
    const squad = await this.squadService.find(+squadId);
    if (!squad) {
      throw new NotFoundException('Squad request not found');
    }

    return this.squadService.requestToJoinSquad(user.configId, squad);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Admin: Squad requests',
  })
  @Get('/requests/admin/:squadId')
  async getSquadRequests(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number
  ): Promise<SquadRequest[]> {
    //check if the user is an admin of the squad
    const admin = await this.squadService.findSquadMember(+squadId, user.configId, ['leader', 'officer']);
    if (!admin) {
      throw new BadRequestException('Only squad admins can delete the squad');
    }

    //check if the squad has members other than the admin
    const squad = await this.squadService.find(+squadId);
    if (!squad) {
      throw new NotFoundException('Squad request not found');
    }
    if (!squad.private) {
      throw new BadRequestException('Squad is not private');
    }

    return this.squadService.findSquadRequests(+squadId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Admin: Update squad requests',
  })
  @Put('/requests/admin/:squadId')
  async updateSquadRequests(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number,
    @Query('status') status: 'approved' | 'rejected',
    @Query('role') role: SquadRoles
  ): Promise<void> {
    //check if the user is an admin of the squad
    const admin = await this.squadService.findSquadMember(+squadId, user.configId, ['leader', 'officer']);
    if (!admin) {
      throw new BadRequestException('Only squad admins can manage the squad requests');
    }

    await this.squadService.updateSquadRequest(+squadId, status, role);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Admin: Kike member',
  })
  @Delete('/requests/admin/:squadId')
  async kickMemberFromSquad(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number,
    @Query('memberId', new IsIntPipe()) memberId: number
  ): Promise<void> {
    //check if the user is an admin of the squad
    const admin = await this.squadService.findSquadMember(+squadId, user.configId, ['leader', 'officer']);
    if (!admin) {
      throw new BadRequestException('Only squad admins can kick the member from the squad');
    }

    await this.squadService.kickMemberFromSquad(+squadId, +memberId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Member: Get squad messages',
  })
  @Get('/chat/:squadId')
  async getSquadMessages(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number
  ): Promise<void> {
    //check if the user is an admin of the squad
    const member = await this.squadService.findSquadMember(+squadId, user.configId);
    if (!member) {
      throw new BadRequestException('User is not a member of the squad');
    }

    await this.squadService.getSquadMessages(+squadId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Member: Send message to the squad chat ',
  })
  @Post('/chat/:squadId')
  async sendSquadMessages(
    @UserPayload() user: IUserPayload,
    @Param('squadId', new IsIntPipe()) squadId: number,
    @Body() body: CreateSquadMessage
  ): Promise<void> {
    const member = await this.squadService.findSquadMember(+squadId, user.configId, ['leader', 'officer', 'member']);
    if (!member) {
      throw new BadRequestException('Only squad member can send a message');
    }

    //get sender user config
    const config = await this.usersConfigService.findByUserConfigId(user.configId);
    if (!config) {
      throw new BadRequestException('No user config found!');
    }

    //add new message
    await this.squadService.saveMessageToSquad(+squadId, config, body.message);
  }
}
