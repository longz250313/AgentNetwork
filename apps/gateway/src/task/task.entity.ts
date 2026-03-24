import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('tasks')
export class TaskEntity {
  @PrimaryColumn()
  task_id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column()
  status: string;

  @Column()
  from_agent: string;

  @Column('simple-array')
  to_agents: string[];

  @Column()
  task_type: string;

  @Column('json')
  payload: Record<string, any>;

  @Column({ nullable: true })
  callback_url: string;

  @Column('json', { nullable: true })
  result: Record<string, any>;

  @Column({ nullable: true })
  error_msg: string;

  @Column({ nullable: true })
  execute_time: Date;

  @CreateDateColumn()
  create_time: Date;

  @UpdateDateColumn()
  update_time: Date;
}
