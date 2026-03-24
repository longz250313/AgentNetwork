import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('memories')
export class MemoryEntity {
  @PrimaryColumn()
  memory_id: string;

  @Column()
  @Index()
  agent_id: string;

  @Column()
  @Index()
  memory_type: string; // 'private', 'shared', 'long_term', 'handshake', 'task'

  @Column({ nullable: true })
  @Index()
  task_id: string;

  @Column({ nullable: true })
  @Index()
  workspace_id: string;

  @Column({ nullable: true })
  @Index()
  connection_id: string;  // 关联的对接记录

  @Column({ nullable: true })
  @Index()
  linked_agent_id: string;  // 关联的对方Agent

  @Column('text')
  content: string;

  @Column('json', { nullable: true })
  embedding: number[]; // 向量嵌入

  @Column('json')
  metadata: Record<string, any>;

  @Column({ default: 1 })
  importance: number; // 重要性评分 1-10

  @Column({ default: 0 })
  access_count: number; // 访问次数

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;

  @Column({ nullable: true })
  expire_time: Date; // 过期时间
}
