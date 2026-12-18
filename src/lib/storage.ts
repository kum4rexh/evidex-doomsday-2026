import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getAwsConfigStatus, getDynamoClient, getS3Client } from "./aws-clients";
import { createInitialCaseState, DEFAULT_CASE_ID } from "./sample-data";
import type { CaseState } from "./types";

// In-memory store for local-demo mode when DynamoDB env vars are not set
let memoryCaseState: CaseState | null = null;

export async function loadCaseState(): Promise<CaseState> {
  const status = getAwsConfigStatus();
  const tableName = process.env.EVIDEX_DDB_TABLE;

  if (status.dynamodb && tableName) {
    try {
      const ddb = getDynamoClient();
      const res = await ddb.send(
        new GetCommand({
          TableName: tableName,
          Key: { caseId: DEFAULT_CASE_ID },
        })
      );
      if (res.Item && res.Item.state) {
        const loaded = res.Item.state as CaseState;
        loaded.awsStatus = status;
        loaded.mode = "aws-live";
        return loaded;
      }
      const initial = createInitialCaseState();
      await saveCaseState(initial);
      return initial;
    } catch (err) {
      console.warn("DynamoDB load failed, using memory fallback:", err);
    }
  }

  if (!memoryCaseState) {
    memoryCaseState = createInitialCaseState();
  }
  memoryCaseState.awsStatus = status;
  return memoryCaseState;
}

export async function saveCaseState(state: CaseState): Promise<void> {
  state.lastUpdated = new Date().toISOString();
  const status = getAwsConfigStatus();
  state.awsStatus = status;
  const tableName = process.env.EVIDEX_DDB_TABLE;

  if (status.dynamodb && tableName) {
    try {
      const ddb = getDynamoClient();
      // Strip large inline base64 strings before writing to DynamoDB (S3 holds raw images)
      const sanitized: CaseState = {
        ...state,
        evidence: state.evidence.map((e) => ({ ...e, imageBase64: undefined })),
      };
      await ddb.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            caseId: state.caseId,
            state: sanitized,
            updatedAt: state.lastUpdated,
          },
        })
      );
      return;
    } catch (err) {
      console.warn("DynamoDB save failed, updating memory fallback:", err);
    }
  }

  memoryCaseState = state;
}

export async function resetCaseState(): Promise<CaseState> {
  const fresh = createInitialCaseState();
  memoryCaseState = fresh;
  await saveCaseState(fresh);
  return fresh;
}

export async function uploadArtifactToS3(params: {
  id: string;
  title: string;
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<string | undefined> {
  const status = getAwsConfigStatus();
  const bucket = process.env.EVIDEX_S3_BUCKET;
  if (!status.s3 || !bucket) return undefined;

  try {
    const s3 = getS3Client();
    if (params.imageBase64) {
      const ext = params.imageMimeType?.includes("png") ? "png" : "jpg";
      const key = `cases/${DEFAULT_CASE_ID}/evidence/${params.id}.${ext}`;
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: Buffer.from(params.imageBase64, "base64"),
          ContentType: params.imageMimeType || "image/jpeg",
        })
      );
      return key;
    }

    const key = `cases/${DEFAULT_CASE_ID}/evidence/${params.id}.json`;
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: JSON.stringify({ id: params.id, title: params.title, content: params.content }, null, 2),
        ContentType: "application/json",
      })
    );
    return key;
  } catch (err) {
    console.warn("S3 upload failed:", err);
    return undefined;
  }
}
