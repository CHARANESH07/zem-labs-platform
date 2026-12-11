import { config } from "@/lib/config";
import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function s3Client() {
  return new S3Client({
    region: config.s3Region,
    endpoint: config.r2Endpoint,
    // Neon Object Storage (and R2) require path-style addressing.
    forcePathStyle: true,
    credentials: { accessKeyId: config.r2AccessKeyId ?? "", secretAccessKey: config.r2SecretAccessKey ?? "" },
  });
}

export async function storePdf(documentId: string, buffer: Buffer): Promise<string> {
  const filename = `${documentId}.pdf`;
  if (config.storageDriver === "s3" && config.r2Endpoint && config.r2Bucket) {
    const client = s3Client();
    await client.send(new PutObjectCommand({ Bucket: config.r2Bucket, Key: `documents/${filename}`, Body: buffer, ContentType: "application/pdf" }));
    return `s3://${config.r2Bucket}/documents/${filename}`;
  }
  // Local filesystem
  const dir = path.join(process.cwd(), config.storageLocalPath ?? "./storage", "documents");
  await fs.mkdir(dir, { recursive: true });
  const filepath = path.join(dir, filename);
  await fs.writeFile(filepath, buffer);
  return `local://${filepath}`;
}

export async function getPdfDownloadUrl(storagePath: string): Promise<string> {
  if (storagePath.startsWith("s3://") && config.r2Endpoint && config.r2Bucket) {
    const key = storagePath.replace(`s3://${config.r2Bucket}/`, "");
    const client = s3Client();
    const command = new GetObjectCommand({ Bucket: config.r2Bucket, Key: key });
    return getSignedUrl(client, command, { expiresIn: 3600 });
  }
  if (storagePath.startsWith("local://")) {
    const filepath = storagePath.replace("local://", "");
    // In dev, serve via /api/documents/:id/download route
    return `/api/documents/download?path=${encodeURIComponent(filepath)}`;
  }
  throw new Error("Unknown storage path: " + storagePath);
}

export async function readPdfBuffer(storagePath: string): Promise<Buffer> {
  if (storagePath.startsWith("s3://") && config.r2Endpoint && config.r2Bucket) {
    const client = s3Client();
    const key = storagePath.replace(`s3://${config.r2Bucket}/`, "");
    const res = await client.send(new GetObjectCommand({ Bucket: config.r2Bucket, Key: key }));
    const chunks: Uint8Array[] = [];
    for await (const chunk of res.Body as AsyncIterable<Uint8Array>) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  if (storagePath.startsWith("local://")) {
    return fs.readFile(storagePath.replace("local://", ""));
  }
  throw new Error("Unknown storage path: " + storagePath);
}