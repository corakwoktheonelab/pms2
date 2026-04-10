import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  Injectable,
  InternalServerErrorException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';

type PresignedUploadTarget = {
  bucketName: string;
  objectKey: string;
  uploadUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
};

type ConsumedBody = {
  sha256: string;
  sizeBytes: number;
  text: string;
};

@Injectable()
export class StorageService {
  private readonly endpointHost = String(
    process.env.MINIO_ENDPOINT || '',
  ).trim();

  private readonly endpointPort = Number(process.env.MINIO_PORT || 443);

  private readonly useSsl =
    String(process.env.MINIO_USE_SSL || 'true').toLowerCase() === 'true';

  private readonly region = String(
    process.env.MINIO_REGION || 'us-east-1',
  ).trim();

  private readonly accessKey = String(
    process.env.MINIO_ACCESS_KEY || '',
  ).trim();

  private readonly secretKey = String(
    process.env.MINIO_SECRET_KEY || '',
  ).trim();

  private readonly bucketName = String(
    process.env.MINIO_BUCKET || '',
  ).trim();

  private readonly presignExpiresSeconds = Number(
    process.env.MINIO_PRESIGN_EXPIRES_SECONDS || 900,
  );

  private readonly forcePathStyle =
    String(process.env.MINIO_FORCE_PATH_STYLE || 'true').toLowerCase() ===
    'true';

  private readonly client = new S3Client({
    region: this.region,
    endpoint: this.getEndpointUrl(),
    forcePathStyle: this.forcePathStyle,
    credentials: {
      accessKeyId: this.accessKey,
      secretAccessKey: this.secretKey,
    },
  });

  getBucketName() {
    return this.bucketName;
  }

  async createPresignedUploadTarget(input: {
    documentId: string;
    companyCode: string;
    documentKind: 'SBOM' | 'HBOM';
    originalFileName: string;
    mimeType?: string;
  }): Promise<PresignedUploadTarget> {
    this.assertConfigured();

    const bucketName = this.bucketName;
    const objectKey = this.buildObjectKey(input);
    const requiredHeaders: Record<string, string> = {};

    if (input.mimeType) {
      requiredHeaders['Content-Type'] = input.mimeType;
    }

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: objectKey,
      ContentType: input.mimeType || undefined,
    });

    const expiresInSeconds = Math.max(60, this.presignExpiresSeconds);
    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      bucketName,
      objectKey,
      uploadUrl,
      expiresAt: new Date(
        Date.now() + expiresInSeconds * 1000,
      ).toISOString(),
      expiresInSeconds,
      requiredHeaders,
    };
  }

  async headObject(bucketName: string, objectKey: string) {
    this.assertConfigured();

    return this.client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      }),
    );
  }

  async readObjectAsString(bucketName: string, objectKey: string) {
    return this.readObjectAsStringWithLimit(bucketName, objectKey);
  }

  async readObjectAsStringWithLimit(
    bucketName: string,
    objectKey: string,
    maxBytes?: number,
  ) {
    this.assertConfigured();

    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      }),
    );

    const content = await this.consumeBody(response.Body, {
      collectText: true,
      maxBytes,
    });

    return content.text;
  }

  async computeObjectSha256(
    bucketName: string,
    objectKey: string,
    maxBytes?: number,
  ) {
    this.assertConfigured();

    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      }),
    );

    const content = await this.consumeBody(response.Body, {
      collectText: false,
      maxBytes,
    });

    return content.sha256;
  }

  private getEndpointUrl() {
    const protocol = this.useSsl ? 'https' : 'http';
    const omitPort =
      (this.useSsl && this.endpointPort === 443) ||
      (!this.useSsl && this.endpointPort === 80);

    return `${protocol}://${this.endpointHost}${
      omitPort ? '' : `:${this.endpointPort}`
    }`;
  }

  private assertConfigured() {
    if (!this.endpointHost || !this.accessKey || !this.secretKey || !this.bucketName) {
      throw new InternalServerErrorException(
        'Object storage is not configured completely for MinIO/S3 access.',
      );
    }
  }

  private buildObjectKey(input: {
    documentId: string;
    companyCode: string;
    documentKind: 'SBOM' | 'HBOM';
    originalFileName: string;
  }) {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const fileName = this.sanitizeFileName(
      input.originalFileName || `${input.documentKind.toLowerCase()}.bin`,
    );

    return [
      'tenant',
      input.companyCode.toUpperCase(),
      input.documentKind.toLowerCase(),
      String(year),
      month,
      `${input.documentId}-${fileName}`,
    ].join('/');
  }

  private sanitizeFileName(value: string) {
    return String(value || 'document.bin')
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private async consumeBody(
    body: unknown,
    options: {
      collectText: boolean;
      maxBytes?: number;
    },
  ): Promise<ConsumedBody> {
    if (!body) {
      return {
        sha256: createHash('sha256').digest('hex'),
        sizeBytes: 0,
        text: '',
      };
    }

    if (typeof body === 'string') {
      return this.consumeBuffer(Buffer.from(body, 'utf8'), options);
    }

    if (Buffer.isBuffer(body)) {
      return this.consumeBuffer(body, options);
    }

    if (
      typeof body === 'object' &&
      body !== null &&
      'transformToByteArray' in body &&
      typeof body.transformToByteArray === 'function'
    ) {
      const bytes = await body.transformToByteArray();
      return this.consumeBuffer(Buffer.from(bytes), options);
    }

    const stream = body as Readable;
    const chunks: Buffer[] = [];
    const hash = createHash('sha256');
    let sizeBytes = 0;
    const maxBytes = this.normalizeMaxBytes(options.maxBytes);

    return new Promise<ConsumedBody>((resolve, reject) => {
      if (!stream || typeof stream.on !== 'function') {
        reject(
          new InternalServerErrorException(
            'Object storage returned an unreadable response body.',
          ),
        );
        return;
      }

      stream.on('data', (chunk) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        sizeBytes += buffer.length;
        if (maxBytes !== null && sizeBytes > maxBytes) {
          stream.destroy(
            new PayloadTooLargeException(
              `Object storage payload exceeds the ${maxBytes}-byte limit.`,
            ),
          );
          return;
        }

        hash.update(buffer);
        if (options.collectText) {
          chunks.push(buffer);
        }
      });
      stream.on('end', () => {
        resolve({
          sha256: hash.digest('hex'),
          sizeBytes,
          text: options.collectText
            ? Buffer.concat(chunks).toString('utf8')
            : '',
        });
      });
      stream.on('error', reject);
    });
  }

  private consumeBuffer(
    buffer: Buffer,
    options: {
      collectText: boolean;
      maxBytes?: number;
    },
  ) {
    const maxBytes = this.normalizeMaxBytes(options.maxBytes);
    if (maxBytes !== null && buffer.byteLength > maxBytes) {
      throw new PayloadTooLargeException(
        `Object storage payload exceeds the ${maxBytes}-byte limit.`,
      );
    }

    return {
      sha256: createHash('sha256').update(buffer).digest('hex'),
      sizeBytes: buffer.byteLength,
      text: options.collectText ? buffer.toString('utf8') : '',
    };
  }

  private normalizeMaxBytes(value: number | undefined) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      return null;
    }

    return Math.floor(value);
  }
}
