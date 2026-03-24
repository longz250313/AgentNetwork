import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('message_events')
export class MessageEventEntity {
  @PrimaryColumn()
  event_id: string;

  @Column()
  type: string;

  @Column()
  from_agent: string;

  @Column()
  to_agent: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column()
  status: string;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  timestamp: Date;
}
