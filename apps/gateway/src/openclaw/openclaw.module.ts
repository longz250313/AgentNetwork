import { Module } from '@nestjs/common';
import { OpenClawService } from './openclaw.service';
import { OpenClawController } from './openclaw.controller';
import { AgentModule } from '../agent/agent.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AgentModule, AuthModule],
  providers: [OpenClawService],
  controllers: [OpenClawController],
  exports: [OpenClawService],
})
export class OpenClawModule {}
