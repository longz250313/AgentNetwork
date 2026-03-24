import { Module, forwardRef } from '@nestjs/common';
import { IntentService } from './intent.service';
import { IntentController } from './intent.controller';
import { AgentModule } from '../agent/agent.module';
import { ConnectionModule } from '../connection/connection.module';

@Module({
  imports: [
    forwardRef(() => AgentModule),
    forwardRef(() => ConnectionModule),
  ],
  providers: [IntentService],
  controllers: [IntentController],
  exports: [IntentService],
})
export class IntentModule {}
