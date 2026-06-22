import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  documentUploadSchema,
  documentConfirmSchema,
  isValidStatusTransition,
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "./index";

describe("documentUploadSchema", () => {
  it("accepts valid upload input", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "bank-statement.pdf",
      fileType: "application/pdf",
      fileSize: 1024 * 1024, // 1 MB
    });
    assert.equal(result.success, true);
  });

  it("accepts all allowed file types", () => {
    for (const fileType of ALLOWED_FILE_TYPES) {
      const result = documentUploadSchema.safeParse({
        fileName: "document.ext",
        fileType,
        fileSize: 1024,
      });
      assert.equal(result.success, true, `Failed for type: ${fileType}`);
    }
  });

  it("rejects unsupported file type", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "file.exe",
      fileType: "application/x-msdownload",
      fileSize: 1024,
    });
    assert.equal(result.success, false);
  });

  it("rejects empty file name", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "",
      fileType: "application/pdf",
      fileSize: 1024,
    });
    assert.equal(result.success, false);
  });

  it("rejects file name with path traversal", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "../etc/passwd",
      fileType: "application/pdf",
      fileSize: 1024,
    });
    assert.equal(result.success, false);
  });

  it("rejects file exceeding max size", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "big-file.pdf",
      fileType: "application/pdf",
      fileSize: MAX_FILE_SIZE_BYTES + 1,
    });
    assert.equal(result.success, false);
  });

  it("accepts file at exactly max size", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "max-file.pdf",
      fileType: "application/pdf",
      fileSize: MAX_FILE_SIZE_BYTES,
    });
    assert.equal(result.success, true);
  });

  it("rejects zero file size", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "empty.pdf",
      fileType: "application/pdf",
      fileSize: 0,
    });
    assert.equal(result.success, false);
  });

  it("rejects negative file size", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "file.pdf",
      fileType: "application/pdf",
      fileSize: -100,
    });
    assert.equal(result.success, false);
  });

  it("rejects file name longer than 255 chars", () => {
    const result = documentUploadSchema.safeParse({
      fileName: "a".repeat(256) + ".pdf",
      fileType: "application/pdf",
      fileSize: 1024,
    });
    assert.equal(result.success, false);
  });
});

describe("documentConfirmSchema", () => {
  it("accepts valid confirm input with CUID", () => {
    const result = documentConfirmSchema.safeParse({
      documentId: "clxyz1234567890abcdef",
      storageKey: "documents/user-123/file.pdf",
    });
    assert.equal(result.success, true);
  });

  it("rejects invalid CUID", () => {
    const result = documentConfirmSchema.safeParse({
      documentId: "not-a-cuid!!!",
      storageKey: "key",
    });
    assert.equal(result.success, false);
  });

  it("rejects empty document ID", () => {
    const result = documentConfirmSchema.safeParse({
      documentId: "",
      storageKey: "key",
    });
    assert.equal(result.success, false);
  });

  it("rejects empty storage key", () => {
    const result = documentConfirmSchema.safeParse({
      documentId: "clxyz1234567890abcdef",
      storageKey: "",
    });
    assert.equal(result.success, false);
  });
});

describe("isValidStatusTransition", () => {
  it("allows PENDING_UPLOAD → UPLOADED", () => {
    assert.equal(isValidStatusTransition("PENDING_UPLOAD", "UPLOADED"), true);
  });

  it("allows UPLOADED → PROCESSING", () => {
    assert.equal(isValidStatusTransition("UPLOADED", "PROCESSING"), true);
  });

  it("allows PROCESSING → PROCESSED", () => {
    assert.equal(isValidStatusTransition("PROCESSING", "PROCESSED"), true);
  });

  it("allows PROCESSING → FAILED", () => {
    assert.equal(isValidStatusTransition("PROCESSING", "FAILED"), true);
  });

  it("allows FAILED → PROCESSING (retry)", () => {
    assert.equal(isValidStatusTransition("FAILED", "PROCESSING"), true);
  });

  it("disallows PENDING_UPLOAD → PROCESSING (skip step)", () => {
    assert.equal(isValidStatusTransition("PENDING_UPLOAD", "PROCESSING"), false);
  });

  it("disallows UPLOADED → PROCESSED (skip step)", () => {
    assert.equal(isValidStatusTransition("UPLOADED", "PROCESSED"), false);
  });

  it("disallows PROCESSED → anything", () => {
    assert.equal(isValidStatusTransition("PROCESSED", "PENDING_UPLOAD"), false);
    assert.equal(isValidStatusTransition("PROCESSED", "UPLOADED"), false);
    assert.equal(isValidStatusTransition("PROCESSED", "PROCESSING"), false);
    assert.equal(isValidStatusTransition("PROCESSED", "FAILED"), false);
  });

  it("disallows same-state transitions", () => {
    assert.equal(isValidStatusTransition("PENDING_UPLOAD", "PENDING_UPLOAD"), false);
    assert.equal(isValidStatusTransition("UPLOADED", "UPLOADED"), false);
  });

  it("disallows backward transitions", () => {
    assert.equal(isValidStatusTransition("UPLOADED", "PENDING_UPLOAD"), false);
    assert.equal(isValidStatusTransition("PROCESSING", "UPLOADED"), false);
    assert.equal(isValidStatusTransition("PROCESSED", "PROCESSING"), false);
  });
});
