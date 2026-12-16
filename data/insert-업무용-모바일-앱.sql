-- 업무용 모바일 앱 자료 등록 (ㅊㄱㅅ 자료검색 knowledge_items)
-- 이미 같은 제목이 있으면 등록하지 않습니다(여러 번 실행해도 안전).
insert into public.knowledge_items (title, tags, body, image_url)
select
  '업무용 모바일 앱',
  array['업무용 모바일 앱', 'm-Swing', '스윙', '캡스홈', '캡스홈어플', '블루코드', 'BLUECODE', '다운로드'],
  $body$★m-Swing 다운로드
https://mswing.skbroadband.com/install.do

★캡스홈어플
https://mobile.adtservice2.adtkorea.net/appstore/
- 접속 후 ID : H+사번
010-9999-9999로 인증

★블루코드
BLUECODE : http://barcode.adtkorea.com
ID : H+사번
PW : adtk0101 또는 1234 접속 후 변경 진행$body$,
  null
where not exists (
  select 1 from public.knowledge_items where title = '업무용 모바일 앱'
)
returning id, title, tags, created_at;
