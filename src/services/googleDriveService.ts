import { google, drive_v3 } from "googleapis";
import { Readable } from "node:stream";

function getDriveClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) throw new Error("Google Drive OAuth credentials are not configured.");

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  google.options({ auth });
  return google.drive({ version: "v3" });
}

function escapeDriveQueryValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function safeSegment(value: string) {
  return value.trim().replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "Dokumen";
}

async function findOrCreateFolder(drive: drive_v3.Drive, name: string, parentId?: string) {
  const parentClause = parentId ? `'${escapeDriveQueryValue(parentId)}' in parents and ` : "";
  const response = await drive.files.list({
    q: `${parentClause}name = '${escapeDriveQueryValue(name)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id,name)",
    pageSize: 1,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  const existing = response.data.files?.[0];
  if (existing?.id) return existing.id;

  const created = await drive.files.create({
    requestBody: { name, mimeType: "application/vnd.google-apps.folder", ...(parentId ? { parents: [parentId] } : {}) },
    fields: "id",
    supportsAllDrives: true,
  });
  if (!created.data.id) throw new Error(`Unable to create Drive folder: ${name}`);
  return created.data.id;
}

export async function ensureEvidenceFolderPath(year: number, period: string, domainOrCategory: string, roleOrOrganization: string) {
  const drive = getDriveClient();
  let parentId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || undefined;
  for (const segment of [
    `EPSS_PSS_PangkalPinang_${year}`,
    period,
    domainOrCategory,
    roleOrOrganization,
  ].map(safeSegment)) {
    parentId = await findOrCreateFolder(drive, segment, parentId);
  }
  if (!parentId) throw new Error("Google Drive folder path was not created.");
  return parentId;
}

export function buildEvidenceFilename(date: Date, role: string, documentType: string, originalFilename: string) {
  const datePart = date.toISOString().slice(0, 10).replaceAll("-", "");
  const extension = originalFilename.includes(".") ? originalFilename.split(".").pop()?.toLowerCase() : "bin";
  const stem = originalFilename.replace(/\.[^/.]+$/, "");
  return `${datePart}_${safeSegment(role)}_${safeSegment(documentType)}_${safeSegment(stem)}.${safeSegment(extension ?? "bin")}`;
}

export async function uploadEvidenceStream(input: {
  stream: Readable;
  mimeType: string;
  originalFilename: string;
  year: number;
  period: string;
  domainOrCategory: string;
  roleOrOrganization: string;
  documentType: string;
}) {
  const drive = getDriveClient();
  const parentId = await ensureEvidenceFolderPath(input.year, input.period, input.domainOrCategory, input.roleOrOrganization);
  const filename = buildEvidenceFilename(new Date(), input.roleOrOrganization, input.documentType, input.originalFilename);
  const response = await drive.files.create({
    requestBody: { name: filename, parents: [parentId] },
    media: { mimeType: input.mimeType, body: input.stream },
    fields: "id,webViewLink,name,size,mimeType",
    supportsAllDrives: true,
  }, {});
  if (!response.data.id) throw new Error("Google Drive did not return a file ID.");
  return {
    driveFileId: response.data.id,
    driveWebViewLink: response.data.webViewLink ?? `https://drive.google.com/open?id=${response.data.id}`,
    storedFilename: response.data.name ?? filename,
    fileSize: response.data.size ? Number(response.data.size) : undefined,
  };
}

export async function deleteFile(fileId: string) {
  const drive = getDriveClient();
  try {
    await drive.files.delete({ fileId, supportsAllDrives: true });
  } catch (error) {
    const responseStatus = typeof error === "object" && error !== null && "response" in error ? Number(((error as { response?: { status?: number } }).response)?.status) : undefined;
    const code = typeof error === "object" && error !== null && "code" in error ? Number((error as { code?: number }).code) : responseStatus;
    if (code !== 404) throw error;
  }
}
