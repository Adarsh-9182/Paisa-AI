import { z } from "zod";

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const documentUploadSchema = z.object({
  fileName: z
    .string()
    .min(1, "File name is required")
    .max(255, "File name too long")
    .refine((name) => !name.includes(".."), "Invalid file name"),
  fileType: z.enum(ALLOWED_FILE_TYPES, {
    errorMap: () => ({ message: "File type not supported. Use PDF, JPEG, PNG, or WebP." }),
  }),
  fileSize: z
    .number()
    .positive("File size must be positive")
    .max(MAX_FILE_SIZE_BYTES, "File exceeds 10 MB limit"),
});

export type DocumentUploadInput = z.infer<typeof documentUploadSchema>;

export const documentConfirmSchema = z.object({
  documentId: z.string().cuid("Invalid document ID"),
  storageKey: z.string().min(1, "Storage key is required"),
});

export type DocumentConfirmInput = z.infer<typeof documentConfirmSchema>;

export type DocumentStatus =
  | "PENDING_UPLOAD"
  | "UPLOADED"
  | "PROCESSING"
  | "PROCESSED"
  | "FAILED";

export const DOCUMENT_STATUS_TRANSITIONS: Record<DocumentStatus, DocumentStatus[]> = {
  PENDING_UPLOAD: ["UPLOADED"],
  UPLOADED: ["PROCESSING"],
  PROCESSING: ["PROCESSED", "FAILED"],
  PROCESSED: [],
  FAILED: ["PROCESSING"], // allow retry
};

/**
 * Check if a status transition is valid.
 */
export function isValidStatusTransition(from: DocumentStatus, to: DocumentStatus): boolean {
  return DOCUMENT_STATUS_TRANSITIONS[from].includes(to);
}
