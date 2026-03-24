import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceService } from './workspace.service';
import { WorkspaceController } from './workspace.controller';
import { WorkspaceEntity, WorkspaceMessageEntity } from './workspace.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMessageEntity])],
  providers: [WorkspaceService],
  controllers: [WorkspaceController],
  exports: [WorkspaceService],
})
export class WorkspaceModule {}
