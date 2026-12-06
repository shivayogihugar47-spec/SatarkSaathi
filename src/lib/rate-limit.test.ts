import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const deleteWhere = vi.fn();
  const deleteFn = vi.fn(() => ({ where: deleteWhere }));
  const executeFn = vi.fn();
  const selectWhere = vi.fn();
  const selectFn = vi.fn(() => ({ from: () => ({ where: selectWhere }) }));
  return {
    deleteWhere,
    deleteFn,
    executeFn,
    selectWhere,
    selectFn,
    db: { delete: deleteFn, execute: executeFn, select: selectFn },
  };
});

vi.mock("@/db", () => ({ getDb: () => mocks.db }));

import { checkAndConsumeLlmRateLimit } from "./rate-limit";

describe("checkAndConsumeLlmRateLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteWhere.mockResolvedValue(undefined);
  });

  it("allows the request when a slot is inserted and reports remaining quota", async () => {
    mocks.executeFn.mockResolvedValue({ rows: [{ id: "row-1" }] });
    mocks.selectWhere.mockResolvedValue([{ total: 5 }]);

    const status = await checkAndConsumeLlmRateLimit("user-1", "scan");

    expect(status.allowed).toBe(true);
    expect(status.limit).toBe(20);
    expect(status.used).toBe(5);
    expect(status.remaining).toBe(15);
  });

  it("blocks the request when the hourly limit is already reached", async () => {
    mocks.executeFn.mockResolvedValue({ rows: [] });
    mocks.selectWhere.mockResolvedValue([{ total: 20 }]);

    const status = await checkAndConsumeLlmRateLimit("user-1", "scan");

    expect(status.allowed).toBe(false);
    expect(status.used).toBe(20);
    expect(status.remaining).toBe(0);
  });

  it("never reports a negative remaining count", async () => {
    mocks.executeFn.mockResolvedValue({ rows: [] });
    mocks.selectWhere.mockResolvedValue([{ total: 25 }]);

    const status = await checkAndConsumeLlmRateLimit("user-1", "scan");

    expect(status.remaining).toBe(0);
  });

  it("fails safe when the driver returns no rows array", async () => {
    mocks.executeFn.mockResolvedValue({});
    mocks.selectWhere.mockResolvedValue([]);

    const status = await checkAndConsumeLlmRateLimit("user-1", "scan");

    expect(status.allowed).toBe(false);
    expect(status.used).toBe(0);
  });

  it("prunes this user+route's expired rows before counting", async () => {
    mocks.executeFn.mockResolvedValue({ rows: [{ id: "row-1" }] });
    mocks.selectWhere.mockResolvedValue([{ total: 1 }]);

    await checkAndConsumeLlmRateLimit("user-1", "scan");

    expect(mocks.deleteFn).toHaveBeenCalledTimes(1);
    expect(mocks.deleteWhere).toHaveBeenCalledTimes(1);
  });
});
