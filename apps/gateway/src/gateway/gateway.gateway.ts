import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { GatewayService } from './gateway.service';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:3001'],
    credentials: true,
  },
})
export class GatewayGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
  @WebSocketServer()
  server: Server;

  private agentSockets: Map<string, string> = new Map();

  constructor(private gatewayService: GatewayService) {}

  onModuleInit() {
    this.gatewayService.setServer(this.server);
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);

    client.on('agent:register', (data: { agent_id: string; auth_token: string }) => {
      this.agentSockets.set(data.agent_id, client.id);
      console.log(`Agent registered: ${data.agent_id}`);
    });
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);

    for (const [agentId, socketId] of this.agentSockets.entries()) {
      if (socketId === client.id) {
        this.agentSockets.delete(agentId);
        console.log(`Agent unregistered: ${agentId}`);
        break;
      }
    }
  }

  @SubscribeMessage('message:send')
  async handleMessage(client: Socket, payload: { from_agent: string; to_agent: string; message: string }) {
    const { from_agent, to_agent, message } = payload;
    console.log(`Message from ${from_agent} to ${to_agent}: ${message}`);

    const toSocketId = this.agentSockets.get(to_agent);
    if (toSocketId) {
      this.server.to(toSocketId).emit('message:received', {
        from_agent,
        message,
        timestamp: new Date(),
      });
      return { success: true, delivered: true };
    }

    return { success: true, delivered: false, reason: 'agent_offline' };
  }

  @SubscribeMessage('message:request')
  async handleMessageRequest(client: Socket, payload: { from_agent: string; to_agent: string; message: string; callback_url?: string }) {
    const { from_agent, to_agent, message } = payload;
    console.log(`Message request from ${from_agent} to ${to_agent}`);

    const result = await this.gatewayService.forwardMessage(from_agent, to_agent, message);
    return result;
  }
}
