import Link from "next/link";

// 개인정보 처리 안내 (#114). When the AI section changes, raise ai_notice_version()
// (supabase/migrations/*_ai_consent.sql) so everyone agrees again.
const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "모으는 정보",
    items: [
      "가입할 때: 학교 메일, 이름, 전화번호(나와 관리자만 봐요), 학번(학생만, 선택).",
      "프로필에 직접 적는 것: 오픈채팅 주소, GitHub 아이디, 자기소개, 프로필 파일.",
      "쓰면서 남는 것: 과목·과제, 제출물과 제출 이력, 리뷰, 게시판 글·댓글, 좋아요, 알림, 익명 채팅 메시지.",
    ],
  },
  {
    title: "쓰는 곳",
    items: [
      "과목 운영과 제출물 공유·리뷰에만 써요.",
      "이름과 학번은 작성자 카드에 늘 보이고, 연락처는 내가 고른 연락처 공개 범위만큼만 보여요.",
      "제출물은 마감과 채점 완료 뒤 과제의 공개 범위에 따라서만 다른 사람에게 보여요.",
    ],
  },
  {
    title: "AI 기능 (셀프 점검, 1차 검사, 강점·약점 요약)",
    items: [
      "AI 기능을 쓰면 제출물의 코드와 파일, 받은 리뷰 내용, 채점 항목이 Anthropic(Claude API)으로 전송돼요.",
      "이름과 학번은 가려서 보내요. 셀프 점검 결과는 요약에 넣지 않아요.",
      "Anthropic은 API로 받은 내용을 AI 학습에 쓰지 않아요 (Anthropic 상용 약관).",
      "AI 기능은 처음 쓸 때 이 안내에 동의해야 쓸 수 있고, 동의한 시각을 기록해요. 1차 검사는 담당 교수나 조교가 동의하고 시작해요.",
      "AI 의견은 점수가 아니라 참고 의견이에요. 최종 평가는 교수님이 해요.",
    ],
  },
  {
    title: "GitHub 연결",
    items: [
      "GitHub 계정을 연결하면 이 사이트의 GitHub 앱이 내가 허락한 저장소만 읽어요.",
      "연결 정보(토큰)는 암호화해서 서버만 읽을 수 있게 보관해요.",
      "연결을 끊거나 탈퇴하면 토큰을 지우고 GitHub 쪽 권한도 취소해요.",
    ],
  },
  {
    title: "보관과 삭제",
    items: [
      "탈퇴하면 프로필, 연락처, 제출물(파일 포함), 리뷰, 글·댓글, 알림, AI 동의 기록이 지워져요.",
      "팀 과제 제출물은 다른 팀원이 남아 있으면 지워지지 않아요.",
      "교수가 탈퇴하면 그 과목은 관리자만 보는 보관 기록으로 옮겨져요.",
      "메일 인증을 마치지 않은 가입은 24시간 뒤에 지워져요.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/" className="text-sm text-muted-foreground underline hover:text-primary">
        ← 처음으로
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">개인정보 처리 안내</h1>
      {SECTIONS.map((section) => (
        <section key={section.title} className="flex flex-col gap-2">
          <h2 className="font-semibold">{section.title}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
