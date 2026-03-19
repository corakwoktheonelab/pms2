/*
    rabbitmq.service.ts
    pms-backend/src/shared/mq/

    RabbitMQ service for message publishing
*/
import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import amqp, { Channel, ChannelModel } from "amqplib";


@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;

  private readonly url =
    process.env.RABBITMQ_URL || "amqp://admin:admin123@rabbitmq:5672";

  private readonly exchange =
    process.env.RABBITMQ_AUDIT_EXCHANGE ||
    process.env.RABBITMQ_EXCHANGE ||
    "lims.topic";

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.close();
  }

  async connect() {
    try {
      this.connection = await amqp.connect(this.url);

      this.connection.on("close", () => {
        console.warn("RabbitMQ closed. Reconnecting...");
        this.scheduleReconnect();
      });

      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(this.exchange, "topic", {
        durable: true,
      });

      console.log("✅ RabbitMQ connected");
    } catch (error) {
      console.error("❌ RabbitMQ connect failed:", error);
      this.scheduleReconnect();
    }
  }

  async publish(routingKey: string, payload: unknown) {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error("RabbitMQ channel not ready");
    }

    const message = {
      timestamp: new Date().toISOString(),
      exchange: this.exchange,
      routingKey,
      payload,
    };

    return this.channel.publish(
      this.exchange,
      routingKey,
      Buffer.from(JSON.stringify(message)),
      {
        persistent: true,
        contentType: "application/json",
        headers: {
          "x-event-source": "login-service-backend",
        },
      }
    );
  }

  async close() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    await this.channel?.close();
    await this.connection?.close();
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => undefined);
    }, 3000);
  }
}
