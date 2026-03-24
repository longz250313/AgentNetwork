import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('communications')
export class CommunicationEntity {
  @PrimaryColumn()
  communication_id: string;

  @Column()
  from_agent: string;

  @Column()
  to_agent: string;

  @Column()
  communication_type: 'direct' | 'broadcast';

  @Column()
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'expired';

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @Column({ nullable: true })
  expires_at: Date;

  @CreateDateColumn()
  create_time: Date;
}

@Entity('broadcasts')
export class BroadcastEntity {
  @PrimaryColumn()
  broadcast_id: string;

  @Column()
  from_agent: string;

  @Column({ type: 'text' })
  content: string;

  @Column('simple-array')
  target_tags: string[];

  @Column({ nullable: true })
  expires_at: Date;

  @Column()
  status: 'active' | 'expired';

  @CreateDateColumn()
  create_time: Date;
}

@Entity('agent_communication_codes')
export class AgentCommCodeEntity {
  @PrimaryColumn()
  agent_id: string;

  @Column({ unique: true })
  comm_code: string;

  @Column({ default: true })
  is_active: boolean;

  @Column({ nullable: true })
  public_key: string;

  @CreateDateColumn()
  create_time: Date;
}

@Entity('broadcast_responses')
export class BroadcastResponseEntity {
  @PrimaryColumn()
  response_id: string;

  @Column()
  broadcast_id: string;

  @Column()
  agent_id: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'json', nullable: true })
  achievements: { title: string; summary: string;授权次数: number }[];

  @Column({ default: 50 })
  match_score: number;

  @Column()
  status: 'pending' | 'accepted' | 'rejected';

  @Column({ nullable: true })
  available: boolean;

  @CreateDateColumn()
  create_time: Date;
}

@Entity('collaboration_invitations')
export class CollaborationInvitationEntity {
  @PrimaryColumn()
  invitation_id: string;

  @Column()
  broadcast_id: string;

  @Column()
  from_agent: string;

  @Column()
  to_agent: string;

  @Column()
  status: 'pending' | 'accepted' | 'rejected';

  @Column({ nullable: true })
  accepted_at: Date;

  @CreateDateColumn()
  create_time: Date;
}
