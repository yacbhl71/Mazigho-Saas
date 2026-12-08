import { afterEach, describe, expect, it, vi } from "vitest";

const blob = vi.hoisted(() => ({ put: vi.fn(), list: vi.fn() }));
vi.mock("@vercel/blob", () => ({ put: blob.put, list: blob.list }));

import { DEFAULT_STORE_MEDIA_QUOTA_BYTES, getStoreMediaUsage, normalizeStoragePublicUrl, storagePut } from "./storage";

describe("storefront storage", () => {
  const originalBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
  const originalBlobStoreId = process.env.BLOB_STORE_ID;
  const originalOidcToken = process.env.VERCEL_OIDC_TOKEN;

  afterEach(() => {
    if (originalBlobToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = originalBlobToken;
    if (originalBlobStoreId === undefined) delete process.env.BLOB_STORE_ID;
    else process.env.BLOB_STORE_ID = originalBlobStoreId;
    if (originalOidcToken === undefined) delete process.env.VERCEL_OIDC_TOKEN;
    else process.env.VERCEL_OIDC_TOKEN = originalOidcToken;
    vi.clearAllMocks();
  });

  it("normalizes a legacy relative media URL against the storage endpoint", () => {
    expect(normalizeStoragePublicUrl("/v1/storage/file/generated/image.jpg", "https://forge.example.test")).toBe(
      "https://forge.example.test/v1/storage/file/generated/image.jpg"
    );
    expect(normalizeStoragePublicUrl("https://cdn.example.test/generated/image.jpg", "https://forge.example.test")).toBe(
      "https://cdn.example.test/generated/image.jpg"
    );
  });

  it("returns the public download URL after a legacy upload", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.BLOB_STORE_ID;
    const originalFetch = global.fetch;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ url: "/v1/storage/upload/result" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ url: "https://cdn.example.test/generated/image.png" }), { status: 200 }));
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(storagePut("generated/image.png", Buffer.from("image"), "image/png")).resolves.toEqual({
      key: "generated/image.png",
      url: "https://cdn.example.test/generated/image.png",
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, expect.any(URL), expect.objectContaining({
      method: "GET",
      headers: { Authorization: expect.stringMatching(/^Bearer .+$/) },
    }));

    global.fetch = originalFetch;
  });

  it("uses Vercel Blob when a project token is configured", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_test";
    blob.put.mockResolvedValue({ url: "https://blob.vercel-storage.com/owner-storefront/22/logo.webp" });

    await expect(storagePut("/owner-storefront/22/logo.webp", Buffer.from("image"), "image/webp")).resolves.toEqual({
      key: "owner-storefront/22/logo.webp",
      url: "https://blob.vercel-storage.com/owner-storefront/22/logo.webp",
    });
    expect(blob.put).toHaveBeenCalledWith("owner-storefront/22/logo.webp", expect.any(Buffer), expect.objectContaining({
      access: "public",
      addRandomSuffix: false,
      contentType: "image/webp",
      token: "vercel_blob_test",
    }));
  });

  it("uses automatically rotated Vercel OIDC credentials when connected to a Blob store", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.BLOB_STORE_ID = "store_example";
    process.env.VERCEL_OIDC_TOKEN = "oidc_test";
    blob.put.mockResolvedValue({ url: "https://example.public.blob.vercel-storage.com/owner-storefront/22/favicon.png" });

    await expect(storagePut("owner-storefront/22/favicon.png", Buffer.from("image"), "image/png")).resolves.toEqual({
      key: "owner-storefront/22/favicon.png",
      url: "https://example.public.blob.vercel-storage.com/owner-storefront/22/favicon.png",
    });
    expect(blob.put).toHaveBeenCalledWith("owner-storefront/22/favicon.png", expect.any(Buffer), expect.objectContaining({
      access: "public",
      contentType: "image/png",
    }));
    expect(blob.put.mock.calls[0][2]).not.toHaveProperty("token");
  });

  it("prioritizes a connected Blob store even before the rotating OIDC value is visible", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.BLOB_STORE_ID = "store_example";
    delete process.env.VERCEL_OIDC_TOKEN;
    blob.put.mockResolvedValue({ url: "https://example.public.blob.vercel-storage.com/owner-storefront/22/logo.png" });

    await expect(storagePut("owner-storefront/22/logo.png", Buffer.from("image"), "image/png")).resolves.toEqual({
      key: "owner-storefront/22/logo.png",
      url: "https://example.public.blob.vercel-storage.com/owner-storefront/22/logo.png",
    });
    expect(blob.put).toHaveBeenCalledOnce();
  });

  it("calculates usage only from the requesting store's Blob paths", async () => {
    process.env.BLOB_STORE_ID = "store_example";
    process.env.VERCEL_OIDC_TOKEN = "oidc_test";
    blob.list
      .mockResolvedValueOnce({ blobs: [{ size: 1024 }, { size: 2048 }], hasMore: false, cursor: undefined })
      .mockResolvedValueOnce({ blobs: [{ size: 4096 }], hasMore: false, cursor: undefined })
      .mockResolvedValueOnce({ blobs: [], hasMore: false, cursor: undefined });

    await expect(getStoreMediaUsage(3150009)).resolves.toEqual({
      usedBytes: 7168,
      quotaBytes: DEFAULT_STORE_MEDIA_QUOTA_BYTES,
      remainingBytes: DEFAULT_STORE_MEDIA_QUOTA_BYTES - 7168,
      managedBy: "vercel_blob",
    });
    expect(blob.list).toHaveBeenNthCalledWith(1, expect.objectContaining({ prefix: "owner-storefront/3150009/" }));
    expect(blob.list).toHaveBeenNthCalledWith(2, expect.objectContaining({ prefix: "studio-storefront/3150009/" }));
    expect(blob.list).toHaveBeenNthCalledWith(3, expect.objectContaining({ prefix: "studio-catalogue/3150009/" }));
  });

  it("rejects an upload before writing when the store quota is exhausted", async () => {
    process.env.BLOB_STORE_ID = "store_example";
    process.env.VERCEL_OIDC_TOKEN = "oidc_test";
    blob.list.mockResolvedValue({ blobs: [{ size: DEFAULT_STORE_MEDIA_QUOTA_BYTES }], hasMore: false, cursor: undefined });

    await expect(storagePut("owner-storefront/22/logo.webp", Buffer.from("image"), "image/webp", { storeId: 22 })).rejects.toThrow("STORE_MEDIA_QUOTA_EXCEEDED");
    expect(blob.put).not.toHaveBeenCalled();
  });

  it("uses the explicit plan quota when a paid shop is allowed more media", async () => {
    process.env.BLOB_STORE_ID = "store_example";
    process.env.VERCEL_OIDC_TOKEN = "oidc_test";
    const proQuota = 1024 * 1024 * 1024;
    blob.list
      .mockResolvedValueOnce({ blobs: [{ size: DEFAULT_STORE_MEDIA_QUOTA_BYTES + 1 }], hasMore: false, cursor: undefined })
      .mockResolvedValueOnce({ blobs: [], hasMore: false, cursor: undefined })
      .mockResolvedValueOnce({ blobs: [], hasMore: false, cursor: undefined });
    blob.put.mockResolvedValue({ url: "https://example.public.blob.vercel-storage.com/owner-storefront/22/pro.webp" });

    await expect(storagePut("owner-storefront/22/pro.webp", Buffer.from("image"), "image/webp", { storeId: 22, quotaBytes: proQuota })).resolves.toMatchObject({ key: "owner-storefront/22/pro.webp" });
    expect(blob.put).toHaveBeenCalledOnce();
  });
});
