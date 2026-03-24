import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentModule } from './agent/agent.module';
import { TaskModule } from './task/task.module';
import { GatewayModule } from './gateway/gateway.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { MemoryModule } from './memory/memory.module';
import { ConnectionModule } from './connection/connection.module';
import { AuthModule } from './auth/auth.module';
import { TunnelModule } from './tunnel/tunnel.module';
import { IntentModule } from './intent/intent.module';
import { OpenClawModule } from './openclaw/openclaw.module';
import { MessageEventModule } from './message-event/message-event.module';
import { CommunicationModule } from './communication/communication.module';
import { ConsensusModule } from './consensus/consensus.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USER || 'agent_network',
      password: process.env.DB_PASSWORD || 'agent_network_123',
      database: process.env.DB_NAME || 'agent_network',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true,
    }),
    AgentModule,
    TaskModule,
    GatewayModule,
    WorkspaceModule,
    MemoryModule,
    ConnectionModule,
    AuthModule,
    TunnelModule,
    IntentModule,
    OpenClawModule,
    MessageEventModule,
    CommunicationModule,
    ConsensusModule,
  ],
})
export class AppModule {}
