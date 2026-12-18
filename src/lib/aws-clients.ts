import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import type { AwsStatus } from "./types";

const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
const modelId = process.env.BEDROCK_MODEL_ID || "us.amazon.nova-lite-v1:0";

export function getAwsConfigStatus(): AwsStatus {
  const hasCreds = Boolean(
    (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI
  );

  return {
    bedrock: hasCreds,
    gemini: Boolean(process.env.GEMINI_API_KEY),
    s3: hasCreds && Boolean(process.env.EVIDEX_S3_BUCKET),
    dynamodb: hasCreds && Boolean(process.env.EVIDEX_DDB_TABLE),
    region,
    modelId,
  };
}

let bedrockClient: BedrockRuntimeClient | null = null;
let s3Client: S3Client | null = null;
let ddbDocClient: DynamoDBDocumentClient | null = null;

export function getBedrockClient(): BedrockRuntimeClient {
  if (!bedrockClient) {
    bedrockClient = new BedrockRuntimeClient({ region });
  }
  return bedrockClient;
}

export function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({ region });
  }
  return s3Client;
}

export function getDynamoClient(): DynamoDBDocumentClient {
  if (!ddbDocClient) {
    const raw = new DynamoDBClient({ region });
    ddbDocClient = DynamoDBDocumentClient.from(raw, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return ddbDocClient;
}
