import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConnectionService } from './connection.service';
import { ConnectionController } from './connection.controller';
import { ConnectionEntity } from './connection.entity';
import { AgentModule } from '../agent/agent.module';
import { MemoryModule } from '../memory/memory.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectionEntity]),
    AgentModule,
    MemoryModule,
  ],
  providers: [ConnectionService],
  controllers: [ConnectionController],
  exports: [ConnectionService],
})
export class ConnectionModule {}
