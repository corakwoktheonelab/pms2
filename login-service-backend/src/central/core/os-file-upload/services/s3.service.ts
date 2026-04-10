import { Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createHash } from 'crypto';

type PresignedUploadTarget = {
  bucketName: string;
  objectKey: string;
  uploadUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
};

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly endpointHost = String(
    process.env.MINIO_ENDPOINT || 'file-s3.theonelab.co',
  ).trim();
  private readonly endpointPort = Number(process.env.MINIO_PORT || 443);
  private readonly useSsl =
    String(process.env.MINIO_USE_SSL || 'true').toLowerCase() === 'true';
  private readonly region = String(process.env.MINIO_REGION || 'us-east-1').trim();
  private readonly forcePathStyle =
    String(process.env.MINIO_FORCE_PATH_STYLE || 'true').toLowerCase() === 'true';
  private readonly presignExpiresSeconds = Number(
    process.env.MINIO_PRESIGN_EXPIRES_SECONDS || 900,
  );

  constructor() {
    this.bucket = process.env.MINIO_BUCKET || 'cra-data';
    const endpoint = this.getEndpointUrl();

    this.client = new S3Client({
      endpoint,
      region: this.region,
      credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY || '',
        secretAccessKey: process.env.MINIO_SECRET_KEY || '',
      },
      forcePathStyle: this.forcePathStyle,
    });

    this.logger.log(`S3 configured: endpoint=${endpoint} bucket=${this.bucket}`);
  }

  async upload(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return key;
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn },
    );
  }

  async createPresignedUploadTarget(input: {
    key: string;
    contentType?: string;
    expiresInSeconds?: number;
  }): Promise<PresignedUploadTarget> {
    const requiredHeaders: Record<string, string> = {};
    if (input.contentType) {
      requiredHeaders['Content-Type'] = input.contentType;
    }

    const expiresInSeconds = Math.max(
      60,
      Number(input.expiresInSeconds || this.presignExpiresSeconds),
    );

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      bucketName: this.bucket,
      objectKey: input.key,
      uploadUrl,
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
      expiresInSeconds,
      requiredHeaders,
    };
  }

  async headObject(bucketName: string, objectKey: string) {
    return this.client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      }),
    );
  }

  async getObjectBuffer(bucketName: string, objectKey: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      }),
    );

    return this.consumeBody(response.Body);
  }

  async computeObjectSha256(bucketName: string, objectKey: string): Promise<string> {
    const buffer = await this.getObjectBuffer(bucketName, objectKey);
    return createHash('sha256').update(buffer).digest('hex');
  }

  private getEndpointUrl() {
    if (this.endpointHost.startsWith('http://') || this.endpointHost.startsWith('https://')) {
      return this.endpointHost;
    }

    const protocol = this.useSsl ? 'https' : 'http';
    const omitPort =
      (this.useSsl && this.endpointPort === 443) ||
      (!this.useSsl && this.endpointPort === 80);

    return `${protocol}://${this.endpointHost}${omitPort ? '' : `:${this.endpointPort}`}`;
  }

  private async consumeBody(body: unknown): Promise<Buffer> {
    if (!body) {
      return Buffer.alloc(0);
    }

    if (Buffer.isBuffer(body)) {
      return body;
    }

    if (typeof body === 'string') {
      return Buffer.from(body, 'utf8');
    }

    if (
      typeof body === 'object' &&
      body !== null &&
      'transformToByteArray' in body &&
      typeof body.transformToByteArray === 'function'
    ) {
      const bytes = await body.transformToByteArray();
      return Buffer.from(bytes);
    }

    if (typeof (body as any).on === 'function') {
      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        (body as NodeJS.ReadableStream)
          .on('data', (chunk) => {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          })
          .on('end', () => resolve())
          .on('error', (error) => reject(error));
      });
      return Buffer.concat(chunks);
    }

    return Buffer.alloc(0);
  }
}
