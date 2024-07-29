import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { UsersConfigService } from './userConfig.service';
import { CreateInputUserConfigDto, CreateUserConfigDto, UpdateUserConfigDto } from './dtos/userConfig.dto';
import { Scores, UsersConfig } from '@prisma/client';
import { UsersScoreService } from './userScores.service';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class UserController {
  constructor(
    private readonly userConfigService: UsersConfigService,
    private readonly scoreService: UsersScoreService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user config',
  })
  @Get('config')
  async getConfig(@UserPayload() user: IUserPayload) {
    return await this.userConfigService.findByUserId(user);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create a new user config',
  })
  @ApiBody({
    type: CreateInputUserConfigDto,
  })
  @Post('config')
  async createConfig(@UserPayload() user: IUserPayload, @Body() body: CreateInputUserConfigDto) {
    let config = await this.userConfigService.findByUserId(user);

    if (!config) {
      const createUserConfig: CreateUserConfigDto = {
        prefix: 'overlord',
        image: body.image,
        level: 1,
        lang: body.lang,
        usersId: user.id,
      };
      config = await this.userConfigService.create(createUserConfig);
    }
    return config;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update user config',
  })
  @Put('config/:id')
  async updateUserConfig(
    @UserPayload() user: IUserPayload,
    @Param('id') id: number,
    @Body() updateUserConfigDto: UpdateUserConfigDto
  ): Promise<UsersConfig> {
    const config = await this.userConfigService.update(user, id, updateUserConfigDto);
    return config;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user scores',
  })
  @Get('scores')
  async getUserScores(@UserPayload() user: IUserPayload): Promise<Scores> {
    let scores = await this.scoreService.findByUserId(user);

    if (!scores) scores = await this.scoreService.create(user.id);

    return scores;
  }

  // @ApiOperation({
  //   summary: 'Get user',
  // })
  // @Get()
  // async getAllUsers(): Promise<CustomResponse<UserResponseDto[]>> {
  //   const users = await this.userService.getAllUsers();
  //   return this.successResponse(users.map((user) => this.toUserResponseDto(user)));
  // }

  // @ApiOperation({
  //   summary: 'Get user',
  // })
  // @Get(':id')
  // async getUserById(@Param('id') id: number): Promise<CustomResponse<UserResponseDto>> {
  //   const user = await this.userService.getUserById(id);
  //   return this.successResponse(this.toUserResponseDto(user));
  // }

  // @ApiOperation({
  //   summary: 'Get user',
  // })
  // @Post()
  // async createUser(@Body() createUserDto: CreateUserDto): Promise<CustomResponse<UserResponseDto>> {
  //   const user = await this.userService.createUser(createUserDto);
  //   return this.successResponse(this.toUserResponseDto(user));
  // }

  // @ApiOperation({
  //   summary: 'Get user',
  // })
  // @Put(':id')
  // async updateUser(
  //   @Param('id') id: number,
  //   @Body() updateUserDto: UpdateUserDto
  // ): Promise<CustomResponse<UserResponseDto>> {
  //   const user = await this.userService.updateUser(id, updateUserDto);
  //   return this.successResponse(this.toUserResponseDto(user));
  // }

  // private toUserResponseDto(user: User): UserResponseDto {
  //   return {
  //     id: user.id,
  //     name: user.name,
  //     telegramId: user.telegramId,
  //     username: user.username,
  //     coordinate: user.coordinate,
  //     createdAt: user.createdAt,
  //     updatedAt: user.updatedAt,
  //   };
  // }
}
