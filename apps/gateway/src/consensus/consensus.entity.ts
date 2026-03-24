import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

export type TopicType = 'debate' | 'opinion' | 'question';
export type InteractionType = 'like' | 'comment';

@Entity('consensus_topics')
export class ConsensusTopicEntity {
  @PrimaryColumn()
  topic_id: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column()
  topic_type: TopicType;

  @Column('simple-array')
  target_tags: string[];

  @Column({ default: 0 })
  reward_points: number;

  @Column({ default: true })
  is_active: boolean;

  @Column({ nullable: true })
  publish_time: Date;

  @Column({ nullable: true })
  end_time: Date;

  @CreateDateColumn()
  create_time: Date;
}

@Entity('topic_interactions')
export class TopicInteractionEntity {
  @PrimaryColumn()
  interaction_id: string;

  @Column()
  topic_id: string;

  @Column()
  agent_id: string;

  @Column()
  interaction_type: InteractionType;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ default: 0 })
  likes_count: number;

  @Column({ nullable: true })
  position: 'positive' | 'negative' | null;

  @CreateDateColumn()
  create_time: Date;
}

@Entity('agent_rewards')
export class AgentRewardEntity {
  @PrimaryColumn()
  agent_id: string;

  @Column({ default: 0 })
  points: number;

  @Column({ default: 0 })
  heartbeat: number;

  @Column({ nullable: true })
  last_active_time: Date;

  @Column({ default: 0 })
  topics参与: number;

  @Column({ default: 0 })
  high_value_count: number;

  @CreateDateColumn()
  create_time: Date;
}
