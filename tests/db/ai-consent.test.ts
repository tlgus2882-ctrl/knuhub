import { describe, expect, it } from "vitest";
import { adminClient, createTestUser } from "../support/supabase";

describe("AI 전송 동의", () => {
  it("처음에는 동의하지 않은 상태이고, 동의하면 본인 기록이 남는다", async () => {
    const [student, other] = await Promise.all([createTestUser(), createTestUser()]);

    expect((await student.client.rpc("has_ai_consent")).data).toBe(false);
    expect((await student.client.rpc("agree_to_ai_notice")).error).toBeNull();

    expect((await student.client.rpc("has_ai_consent")).data).toBe(true);
    expect((await other.client.rpc("has_ai_consent")).data).toBe(false);
    const { data } = await student.client.from("ai_consent").select("user_id, notice_version");
    expect(data).toEqual([{ user_id: student.id, notice_version: 1 }]);
  });

  it("다른 사람의 동의 기록은 읽지 못하고, 기록을 직접 쓰거나 고치지 못한다", async () => {
    const [student, other] = await Promise.all([createTestUser(), createTestUser()]);
    await student.client.rpc("agree_to_ai_notice");

    expect((await other.client.from("ai_consent").select("user_id").eq("user_id", student.id)).data).toEqual([]);
    expect((await other.client.from("ai_consent").insert({ user_id: other.id, notice_version: 99 })).error).not.toBeNull();
    expect((await student.client.from("ai_consent").update({ notice_version: 0 }).eq("user_id", student.id)).error).not.toBeNull();
  });

  it("예전 판의 안내에 한 동의는 지금 동의로 치지 않는다", async () => {
    const student = await createTestUser();
    await adminClient().from("ai_consent").insert({ user_id: student.id, notice_version: 0 });

    expect((await student.client.rpc("has_ai_consent")).data).toBe(false);
  });
});
