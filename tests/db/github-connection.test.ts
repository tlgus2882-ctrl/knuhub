import { describe, expect, it } from "vitest";
import { adminClient, anonClient, createTestUser } from "../support/supabase";

async function connect(userId: string, login: string) {
  const { error } = await adminClient().from("github_connection").insert({ user_id: userId, github_login: login, access_token: "sealed" });
  if (error) throw error;
}

describe("GitHub 연결", () => {
  it("토큰 테이블은 브라우저용 권한으로 읽지도 쓰지도 못한다 (본인도)", async () => {
    const student = await createTestUser();
    await connect(student.id, "student-gh");

    for (const client of [student.client, anonClient()]) {
      expect((await client.from("github_connection").select("access_token")).error).not.toBeNull();
      expect((await client.from("github_connection").insert({ user_id: student.id, github_login: "x", access_token: "x" })).error).not.toBeNull();
      expect((await client.from("github_connection").delete().eq("user_id", student.id)).error).not.toBeNull();
    }
  });

  it("본인에게는 연결한 GitHub 아이디만 보인다", async () => {
    const [student, other] = await Promise.all([createTestUser(), createTestUser()]);
    await connect(student.id, "student-gh");

    expect((await student.client.rpc("my_github_login")).data).toBe("student-gh");
    expect((await other.client.rpc("my_github_login")).data).toBeNull();
  });

  it("탈퇴하면 연결도 지워진다", async () => {
    const student = await createTestUser();
    await connect(student.id, "student-gh");

    await adminClient().auth.admin.deleteUser(student.id);

    expect((await adminClient().from("github_connection").select("user_id").eq("user_id", student.id)).data).toEqual([]);
  });
});
