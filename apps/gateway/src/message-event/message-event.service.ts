import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { MessageEventEntity } from './message-event.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MessageEventService {
  constructor(
    @InjectRepository(MessageEventEntity)
    private eventRepo: Repository<MessageEventEntity>,
  ) {}

  async create(data: {
    type: string;
    from_agent: string;
    to_agent: string;
    content?: string;
    status: string;
    metadata?: Record<string, any>;
  }): Promise<MessageEventEntity> {
    const event = this.eventRepo.create({
      event_id: uuidv4(),
      ...data,
      timestamp: new Date(),
    });
    return this.eventRepo.save(event);
  }

  async findAll(limit = 100): Promise<MessageEventEntity[]> {
    return this.eventRepo.find({
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }

  async findByAgent(agentId: string, limit = 100): Promise<MessageEventEntity[]> {
    return this.eventRepo.find({
      where: [
        { from_agent: agentId },
        { to_agent: agentId },
      ],
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }

  async findRecent(since: Date, limit = 100): Promise<MessageEventEntity[]> {
    return this.eventRepo.find({
      where: {
        timestamp: LessThan(since),
      },
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }
}
