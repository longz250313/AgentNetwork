import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('agent_keys')
export class AgentKeyEntity {
  @PrimaryColumn()
  key_id: string;

  @Column()
  agent_id: string;

  @Column()
  key_name: string;

  @Column()
  api_key: string;

  @Column({ default: 'active' })
  status: string;

  @Column({ default: 0 })
  request_count: number;

  @Column({ nullable: true })
  last_used: Date;

  @Column({ nullable: true })
  expire_time: Date;

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;
}

@Entity('api_logs')
export class ApiLogEntity {
  @PrimaryColumn()
  log_id: string;

  @Column()
  agent_id: string;

  @Column()
  endpoint: string;

  @Column()
  method: string;

  @Column({ default: 200 })
  status_code: number;

  @Column('json', { nullable: true })
  request_body: Record<string, any>;

  @Column('json', { nullable: true })
  response_body: Record<string, any>;

  @Column({ nullable: true })
  ip_address: string;

  @Column({ nullable: true })
  user_agent: string;

  @Column({ nullable: true })
  signature: string;

  @Column({ default: 0 })
  duration_ms: number;

  @CreateDateColumn()
  create_time: Date;
}
