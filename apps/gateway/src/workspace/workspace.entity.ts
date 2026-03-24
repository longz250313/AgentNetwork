import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('workspaces')
export class WorkspaceEntity {
  @PrimaryColumn()
  workspace_id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column()
  owner: string;

  @Column('simple-array')
  agent_ids: string[];

  @Column('simple-array')
  task_ids: string[];

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;
}

@Entity('workspace_messages')
export class WorkspaceMessageEntity {
  @PrimaryColumn()
  message_id: string;

  @Column()
  workspace_id: string;

  @Column()
  agent_id: string;

  @Column()
  content: string;

  @Column('json', { nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  create_time: Date;
}
