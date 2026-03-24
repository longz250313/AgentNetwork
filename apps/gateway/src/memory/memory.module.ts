import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemoryService } from './memory.service';
import { MemoryController } from './memory.controller';
import { MemoryEntity } from './memory.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MemoryEntity])],
  providers: [MemoryService],
  controllers: [MemoryController],
  exports: [MemoryService],
})
export class MemoryModule {}
