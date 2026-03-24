import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('agents')
export class AgentEntity {
  @PrimaryColumn()
  agent_id: string;

  @Column()
  name: string;

  @Column()
  env_type: string;

  @Column()
  owner: string;

  @Column()
  endpoint: string;

  @Column('simple-array')
  capabilities: string[];

  @Column()
  status: string;

  @Column({ default: '' })
  auth_token: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  goal: string;

  @Column({ nullable: true })
  contact_direction: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ nullable: true })
  company: string;

  @Column({ nullable: true })
  role: string;

  @Column({ nullable: true })
  location: string;

  @Column({ default: 50 })
  trust_score: number;

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;
}
