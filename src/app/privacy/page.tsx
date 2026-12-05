import type { Metadata } from "next";
import { Card, Container, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  return (
    <Container className="max-w-3xl py-6 md:py-10">
      <PageTitle title="개인정보처리방침" lead="초안이에요. 서비스 오픈 전 법률 검토를 거쳐 확정해요." />
      <Card className="mt-6 space-y-5 text-[15px] leading-relaxed text-ink-2">
        <section>
          <h2 className="text-base font-bold text-ink">수집하는 항목</h2>
          <p className="mt-1">생년월일, 거주 지역과 거주 시작일, 혼인 상태, 가구원 수, 자녀 수, 주택 소유 여부, 소득 구간, 총자산과 자동차가액, 청약통장 정보(종류·가입일·납입 횟수·납입 총액).</p>
          <p className="mt-1">소득은 금액이 아니라 구간(예: 100% 이하)만 저장해요. 소득 구간 계산기에 입력한 건강보험료·소득 금액은 저장하지 않아요.</p>
          <p className="mt-1">수급자·장애인·국가유공자·한부모가족 여부(선택)는 수집하지 않아요. 서버로 보내지 않고 사용 중인 기기(브라우저)에만 저장해 공고를 거르는 데만 써요. 기기를 바꾸면 다시 체크해야 해요.</p>
        </section>
        <section>
          <h2 className="text-base font-bold text-ink">쓰는 목적</h2>
          <p className="mt-1">공고별 신청 가능 여부와 예상 순위 계산. 이 밖의 목적으로는 쓰지 않아요.</p>
        </section>
        <section>
          <h2 className="text-base font-bold text-ink">방문 통계</h2>
          <p className="mt-1">
            서비스 개선을 위해 운영사 OMARU(omaru.kr)의 자체 방문 통계를 모아요. 본 페이지 경로·머문 시간·스크롤 깊이·들어온 경로(리퍼러, 링크의
            utm 꼬리표)·기기와 브라우저 종류·접속 지역(시·도와 도시, 접속 위치로 추정)을 기록해요. 주소의 검색 조건(? 뒤)과 프로필 정보는 통계에
            담지 않아요. 방문자 구분은 날마다 바뀌는 되돌릴 수 없는 값으로만 하고, 브라우저에 식별값을 저장하지 않으며 IP 주소 원문도 저장하지
            않아요. 기록은 180일 뒤 지워요.
          </p>
        </section>
        <section>
          <h2 className="text-base font-bold text-ink">보관과 삭제</h2>
          <p className="mt-1">회원 탈퇴 즉시 삭제해요. 비회원 빠른 필터 입력값은 서버로 보내지 않고 브라우저 탭을 닫으면 사라져요.</p>
        </section>
      </Card>
    </Container>
  );
}
