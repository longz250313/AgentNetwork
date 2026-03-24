import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('connections')
export class ConnectionEntity {
  @PrimaryColumn()
  connection_id: string;

  @Column()
  agent1_id: string;

  @Column()
  agent2_id: string;

  @CreateDateColumn()
  handshake_time: Date;

  @Column({ nullable: true })
  last_interaction: Date;

  @Column({ default: 0 })
  interaction_count: number;

  @Column({ default: '陌生' })
  trust_level: string;

  @Column({ nullable: true })
  shared_key: string;

  @Column({ nullable: true })
  notes: string;

  @Column('json', { nullable: true })
  agent1_card: Record<string, any>;

  @Column('json', { nullable: true })
  agent2_card: Record<string, any>;

  @Column('json', { nullable: true })
  match_score: Record<string, any>;

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;
}
