const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./index-DABd9WKj.js","./index-B8gQz61c.js","./index-B0yYNLIw.css"])))=>i.map(i=>d[i]);
import{_ as Ge,r as o,i as q,s as S,S as Se,j as e,M as te,e as Ze,h as ie,k as he,o as Xe,p as Ee,u as we,A as Ye,q as le,I as Le,t as ce,v as oe,Z as Je,w as Ae,x as T,y as Te,z as ee,B as de,D as ue,E as pe,F as me}from"./index-B8gQz61c.js";const Me=180,et=4500,tt="글자 자동 추출에 실패했습니다. 직접 키워드를 입력해 주세요.",nt="잠금 자료는 보안을 위해 자동 글자 추출을 건너뜁니다.",ze=/[\uAC00-\uD7A3]/,De=/^(?:\d{1,3}\.){3}\d{1,3}$/,Pe=/^(?:0\d{1,2}-?\d{3,4}-?\d{4}|1[5-9]\d{2}-?\d{4})$/,st=/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9._+#-]*$/,at=/^[._\-+#/]+|[._\-+#/]+$/g,rt=new Set(["tv","ip","pc","cm","id","hd","kb","mb","gb","hz","ms","no","ok"]),it=new Set(["및","또는","그리고","하지만","그러나","경우","대한","통해","따라","위해","때문","각각","모든","다른","같은","같이","함께","에서","에게","으로","까지","부터","보다","처럼","하며","하면","하고","한다","된다","있는","없는","하는","되는","위한","관한","관련","이러한","그러한","어떤","여기","이것","그것","저것","이때","그때","다시","먼저","다음","이전","아래","상단","하단","좌측","우측","가운데","중앙","합니다","있습니다","입니다","됩니다","없습니다","하세요","주세요","바랍니다","하시기","있으며","하며","되며","이며","에는","에도","에서도","으로는","the","and","for","with","from","this","that","are","was","were","you","your","not","but","all","can","will","has","have","been","into","than","then","when","where","which","who","how","its","our","out","use","using","http","https","www"]);function Fe(n){if(De.test(n))return n.split(".").every(c=>Number(c)<=255)?6:-1;if(Pe.test(n))return 6;if(ze.test(n))return 2.4;const s=/[A-Za-z]/.test(n),i=/\d/.test(n);return s&&i?3.2:s?1.6:.6}function lt(n){if(!n)return!1;const s=Array.from(n).length;if(s<2||s>32||!st.test(n))return!1;const i=n.toLowerCase();if(it.has(i)||Fe(n)<0)return!1;if(ze.test(n)){const j=(n.match(/[\uAC00-\uD7A3]/g)||[]).length;return j<2?s>2&&/[A-Za-z0-9]/.test(n)&&j>=1:!0}if(De.test(n)||Pe.test(n))return!0;const c=i.replace(/[^a-z0-9]/g,"");return c?/[a-z]/.test(c)?!(s===2&&!rt.has(i)||new Set(c).size<2):/^\d{3,6}$/.test(c):!1}function Ce(n){let s=0;return/[a-z]/.test(n)&&(s+=1),/[A-Z]/.test(n)&&(s+=.5),s}function ct(n,{max:s=Me,maxChars:i=et}={}){const c=String(n||"").normalize("NFKC");if(!c.trim())return[];const j=c.split(/[\s,;:|/()[\]{}<>"'`~!?·•…※→←↑↓▶◀■□●○◎★☆✓✔©®™=*^\\]+/),p=new Map;let m=0;for(const b of j){const h=b.replace(at,"");if(!lt(h))continue;const C=h.toLowerCase(),l=p.get(C);l?(l.count+=1,Ce(h)>Ce(l.token)&&(l.token=h)):p.set(C,{token:h,count:1,index:m++})}if(!p.size)return[];const x=Array.from(p.values()).map(b=>({...b,score:Fe(b.token)+Math.min(b.count,5)*1.2+Math.min(Array.from(b.token).length,14)*.15}));x.sort((b,h)=>h.score-b.score||b.index-h.index);const d=[];let f=0;for(const b of x){if(d.length>=s)break;const h=f+b.token.length;h>i||(d.push(b),f=h)}return d.sort((b,h)=>b.index-h.index),d.map(b=>b.token)}function $e(n,s,{max:i=Me}={}){const c=[],j=new Set,p=m=>{const x=String(m||"").replace(/[\u0000-\u001f]/g," ").replace(/^#+/,"").replace(/\s+/g," ").trim();if(!x)return;const d=x.toLowerCase();j.has(d)||(j.add(d),c.push(x))};for(const m of n||[])p(m);for(const m of s||[])p(m);return c.slice(0,i)}let G=0,J=null;function X(){G+=1;const n=J;if(J=null,n)try{n.terminate()}catch{}}async function ot(n,{onProgress:s}={}){var j;const i=++G;let c=null;try{const p=await Ge(()=>import("./index-DABd9WKj.js").then(f=>f.i),__vite__mapDeps([0,1,2]),import.meta.url),m=(p==null?void 0:p.createWorker)||((j=p==null?void 0:p.default)==null?void 0:j.createWorker);if(typeof m!="function")throw new Error("OCR 모듈을 불러오지 못했어요.");if(i!==G)return null;if(c=await m("kor+eng",1,{logger:f=>{if(i!==G||typeof s!="function")return;const b=String((f==null?void 0:f.status)||""),h=typeof(f==null?void 0:f.progress)=="number"?f.progress:null,C=h===null?null:Math.max(0,Math.min(100,Math.round(h*100)));s({status:b,progress:C})},errorHandler:f=>{console.warn("[OCR]",f)}}),i!==G){try{await c.terminate()}catch{}return null}J=c;const{data:x}=await c.recognize(n);if(i!==G)return null;const d=String((x==null?void 0:x.text)||"");return{text:d,keywords:ct(d),confidence:typeof(x==null?void 0:x.confidence)=="number"?x.confidence:null}}catch(p){if(i!==G)return null;throw p}finally{if(c){J===c&&(J=null);try{await c.terminate()}catch{}}}}const Re=`-- =====================================================================
--  ㅊㄱㅅ 자료검색 — 검색어 통계(search_logs) 기록표 설정 SQL
--  사용법: Supabase 대시보드 > 왼쪽 메뉴 SQL Editor > New query >
--          이 파일 내용 전체를 붙여넣고 [Run] 한 번만 누르면 됩니다.
--  여러 번 실행해도 안전하도록 작성했습니다(이미 있으면 건너뜀).
-- =====================================================================
--  기록 내용: 검색어(query)·탭(tab)·결과 수(result_count)·시각(created_at)만 익명 저장
--            이름·전화번호·IP·기기 ID 같은 개인정보는 기록하지 않습니다.
--  권한(RLS)
--    - 누구나(anon, authenticated): INSERT만 가능 (읽기·수정·삭제 불가)
--    - 로그인한 관리자(authenticated): SELECT·DELETE만 가능 (수정 불가)
-- =====================================================================

-- 1) 검색어 기록표
create table if not exists public.search_logs (
  id bigint generated always as identity primary key,
  query text not null check (char_length(trim(query)) between 1 and 60),
  tab text not null check (tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')),
  result_count integer not null default 0 check (result_count >= 0),
  created_at timestamptz not null default now()
);

comment on table public.search_logs is 'ㅊㄱㅅ 앱 6개 탭의 익명 검색어 기록(검색어·탭·결과 수·시각)';

create index if not exists idx_search_logs_created_at on public.search_logs (created_at desc);
create index if not exists idx_search_logs_tab_created on public.search_logs (tab, created_at desc);

-- 2) 표 접근 권한 — 필요한 것만 최소로 허용
grant insert on public.search_logs to anon, authenticated;
grant select, delete on public.search_logs to authenticated;
grant usage, select on sequence public.search_logs_id_seq to anon, authenticated;

revoke select, delete, update on public.search_logs from anon;
revoke update on public.search_logs from authenticated;

-- 3) 행 수준 보안(RLS)
alter table public.search_logs enable row level security;

-- 누구나 익명으로 검색어 INSERT만 가능 (읽기/수정/삭제 불가)
drop policy if exists "Anyone can insert search logs" on public.search_logs;
create policy "Anyone can insert search logs"
  on public.search_logs for insert
  to anon, authenticated
  with check (
    char_length(trim(query)) between 1 and 60
    and tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')
    and result_count >= 0
  );

-- 읽기·삭제는 로그인된 관리자 계정(authenticated, 회원가입 차단 상태)만 가능
drop policy if exists "Admin can read search logs" on public.search_logs;
create policy "Admin can read search logs"
  on public.search_logs for select
  to authenticated
  using (true);

drop policy if exists "Admin can delete search logs" on public.search_logs;
create policy "Admin can delete search logs"
  on public.search_logs for delete
  to authenticated
  using (true);

-- 4) 새 표를 API(PostgREST)가 바로 알아보도록 스키마 캐시를 새로 고칩니다.
notify pgrst, 'reload schema';
`,Y={search:"검색",remote:"리모컨",rnid:"RNID",policy:"정책",branch:"지점",contact:"연락처"},dt=[{id:"today",label:"오늘"},{id:"7d",label:"최근 7일"},{id:"all",label:"전체"}],be=1e3,fe=15,Be=30;function ut(n){return String(n||"").trim().replace(/\s+/g," ").toLowerCase()}function pt(n,s=new Date){if(n==="all")return null;const i=new Date(s.getFullYear(),s.getMonth(),s.getDate());return n==="7d"&&i.setDate(i.getDate()-6),i.toISOString()}function qe(n){if(!n)return!1;const s=String(n.code||""),i=String(n.message||"");return s==="42P01"||s==="PGRST205"||/could not find the table|relation .*does not exist/i.test(i)}function Z(n){return String(n).padStart(2,"0")}function mt(n){const s=new Date(n);return Number.isNaN(s.getTime())?"":`${Z(s.getMonth()+1)}/${Z(s.getDate())} ${Z(s.getHours())}:${Z(s.getMinutes())}`}function bt(n){return n?`${Z(n.getHours())}:${Z(n.getMinutes())}:${Z(n.getSeconds())}`:""}function ht(n){const s=Array.isArray(n)?n:[],i=new Set,c=new Map;let j=0;s.forEach(d=>{const f=ut(d==null?void 0:d.query);if(!f)return;const b=Math.max(0,Math.round(Number(d==null?void 0:d.result_count)||0)),h=Y[d==null?void 0:d.tab]?d.tab:"search";i.add(f),b===0&&(j+=1);const C=`${h}::${f}`;let l=c.get(C);l||(l={key:C,tab:h,query:String(d.query).trim(),count:0,zeroCount:0,results:[]},c.set(C,l)),l.count+=1,b===0&&(l.zeroCount+=1),l.results.length<8&&l.results.push(b)});const p=Array.from(c.values()),m=[...p].sort((d,f)=>f.count-d.count||d.query.localeCompare(f.query,"ko")).slice(0,fe),x=p.filter(d=>d.zeroCount>0).sort((d,f)=>f.zeroCount-d.zeroCount||f.count-d.count||d.query.localeCompare(f.query,"ko")).slice(0,fe);return{total:s.length,kindCount:i.size,zeroRows:j,popular:m,zeroQueries:x,recent:s.slice(0,Be)}}async function ft(n){var s;try{if((s=navigator.clipboard)!=null&&s.writeText)return await navigator.clipboard.writeText(n),!0}catch{}try{const i=document.createElement("textarea");i.value=n,i.setAttribute("readonly",""),i.style.position="fixed",i.style.opacity="0",document.body.appendChild(i),i.select();const c=document.execCommand("copy");return document.body.removeChild(i),c}catch{return!1}}function gt({showToast:n}){const[s,i]=o.useState("7d"),[c,j]=o.useState([]),[p,m]=o.useState(!0),[x,d]=o.useState(""),[f,b]=o.useState(!1),[h,C]=o.useState(null),[l,A]=o.useState(""),[z,H]=o.useState(!1),[y,D]=o.useState(!1),w=o.useCallback(async()=>{if(!q||!S){m(!1),j([]),b(!1),d("지금은 데모 모드라 검색어 통계를 불러오지 않아요.");return}m(!0),d("");let r=S.from(Se).select("id, query, tab, result_count, created_at").order("created_at",{ascending:!1}).limit(be);const E=pt(s);E&&(r=r.gte("created_at",E));const{data:L,error:$}=await r;if($){qe($)?(b(!0),j([]),D(!1)):(b(!1),d($.message||"검색어 통계를 불러오지 못했어요.")),m(!1);return}const t=Array.isArray(L)?L:[];j(t),D(t.length>=be),b(!1),d(""),C(new Date),m(!1)},[s]);o.useEffect(()=>{w()},[w]);const N=o.useMemo(()=>ht(c),[c]);async function P(){await ft(Re)?n==null||n("SQL을 복사했어요. Supabase SQL Editor에 붙여넣고 Run 한 번만 눌러 주세요."):n==null||n("복사하지 못했어요. “SQL 보기”를 열어 직접 복사해 주세요.","error")}async function U(){if(!(!q||!S)&&window.confirm(`검색어 기록을 모두 비울까요?
비운 기록은 되돌릴 수 없어요.`)){H(!0);try{const{error:r}=await S.from(Se).delete().gte("id",0);if(r){qe(r)?b(!0):n==null||n(r.message||"기록을 비우지 못했어요.","error");return}j([]),A(""),n==null||n("검색어 기록을 모두 비웠어요."),await w()}catch(r){n==null||n((r==null?void 0:r.message)||"기록을 비우지 못했어요.","error")}finally{H(!1)}}}return f?e.jsx("div",{className:"stats-wrap",children:e.jsxs("div",{className:"stats-missing",role:"status",children:[e.jsx("span",{className:"stats-missing-badge",children:"search_logs"}),e.jsxs("p",{className:"stats-missing-title",children:["아직 Supabase에 ",e.jsx("code",{children:"search_logs"})," 기록표가 만들어지지 않았어요."]}),e.jsx("p",{className:"small",children:"아래 SQL을 Supabase SQL Editor에서 한 번만 실행하면 검색어 통계가 바로 켜져요. 그 전까지 앱은 평소처럼 동작하고, 검색어는 어디에도 저장되지 않아요."}),e.jsxs("div",{className:"stats-missing-actions",children:[e.jsx("button",{type:"button",className:"btn btn-primary",onClick:P,children:"SQL 복사"}),e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:w,disabled:p,children:p?"새로고침 중…":"새로고침"})]}),e.jsxs("details",{className:"stats-sql-details",children:[e.jsx("summary",{children:"SQL 보기"}),e.jsx("pre",{className:"stats-sql",children:Re})]})]})}):e.jsxs("div",{className:"stats-wrap",children:[e.jsxs("div",{className:"stats-toolbar",children:[e.jsx("div",{className:"stats-periods",role:"group","aria-label":"기간 선택",children:dt.map(r=>e.jsx("button",{type:"button",className:s===r.id?"stats-period active":"stats-period",onClick:()=>i(r.id),"aria-pressed":s===r.id,children:r.label},r.id))}),e.jsx("button",{type:"button",className:"btn btn-ghost stats-refresh",onClick:w,disabled:p,children:p?"불러오는 중…":"새로고침"})]}),h?e.jsxs("p",{className:"stats-updated small",children:[bt(h)," 기준 · 최근 ",be.toLocaleString(),"건까지 집계",y?" (가득 참)":""]}):null,x?e.jsxs("div",{className:"notice notice-error",role:"alert",children:[e.jsx("p",{children:"검색어 통계를 불러오지 못했어요."}),e.jsx("p",{className:"small",children:x}),e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:w,children:"다시 시도"})]}):null,p&&!c.length&&!x?e.jsxs("div",{className:"skeleton-list",children:[e.jsx("div",{className:"skeleton"}),e.jsx("div",{className:"skeleton"})]}):e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"stats-summary",children:[e.jsxs("div",{className:"stats-card",children:[e.jsx("span",{className:"stats-card-label",children:"총 검색"}),e.jsx("strong",{className:"stats-card-value",children:N.total.toLocaleString()}),e.jsx("span",{className:"stats-card-unit",children:"건"})]}),e.jsxs("div",{className:"stats-card",children:[e.jsx("span",{className:"stats-card-label",children:"검색어 종류"}),e.jsx("strong",{className:"stats-card-value",children:N.kindCount.toLocaleString()}),e.jsx("span",{className:"stats-card-unit",children:"개"})]}),e.jsxs("div",{className:N.zeroRows?"stats-card stats-card-warn":"stats-card",children:[e.jsx("span",{className:"stats-card-label",children:"결과 0건"}),e.jsx("strong",{className:"stats-card-value",children:N.zeroRows.toLocaleString()}),e.jsx("span",{className:"stats-card-unit",children:"건"})]})]}),!p&&!N.total&&!x?e.jsxs("div",{className:"stats-empty",children:[e.jsx("p",{className:"stats-empty-title",children:"이 기간에 기록된 검색어가 없어요."}),e.jsx("p",{className:"small",children:"앱에서 검색어를 입력하면 결과 수와 함께 여기에 쌓여요."})]}):null,N.popular.length?e.jsxs("section",{className:"stats-panel",children:[e.jsxs("div",{className:"stats-panel-head",children:[e.jsxs("h3",{children:["인기 검색어 TOP ",fe]}),e.jsx("span",{className:"small",children:"누르면 결과 수"})]}),e.jsx("ol",{className:"stats-rank-list",children:N.popular.map((r,E)=>{const L=l===r.key,$=r.results.length?r.results.reduce((t,g)=>t+g,0)/r.results.length:0;return e.jsxs("li",{children:[e.jsxs("button",{type:"button",className:L?"stats-rank-row open":"stats-rank-row",onClick:()=>A(L?"":r.key),"aria-expanded":L,children:[e.jsx("span",{className:E<3?"stats-rank-no top":"stats-rank-no",children:E+1}),e.jsx("span",{className:"stats-rank-query",children:r.query}),e.jsx("span",{className:`stats-tab-badge tab-${r.tab}`,children:Y[r.tab]}),e.jsxs("span",{className:"stats-rank-count",children:[r.count,"회"]})]}),L?e.jsxs("p",{className:"stats-rank-detail",children:["결과 수(최근순): ",r.results.map(t=>`${t}건`).join(" · "),r.results.length?` · 평균 ${$.toFixed(1)}건`:""]}):null]},r.key)})})]}):null,e.jsxs("section",{className:"stats-panel",children:[e.jsx("div",{className:"stats-panel-head",children:e.jsxs("h3",{children:["결과 0건 검색어 ",e.jsx("span",{className:"stats-panel-sub",children:"자료 추가 후보"})]})}),N.zeroQueries.length?e.jsx("ul",{className:"stats-zero-list",children:N.zeroQueries.map(r=>e.jsxs("li",{className:"stats-zero-row",children:[e.jsx("span",{className:"stats-zero-query",children:r.query}),e.jsx("span",{className:`stats-tab-badge tab-${r.tab}`,children:Y[r.tab]}),e.jsxs("span",{className:"stats-zero-count",children:[r.zeroCount,"회"]})]},r.key))}):e.jsx("p",{className:"stats-panel-empty small",children:"결과 0건으로 기록된 검색어가 없어요."})]}),e.jsxs("section",{className:"stats-panel",children:[e.jsx("div",{className:"stats-panel-head",children:e.jsxs("h3",{children:["최근 검색 ",Be,"건"]})}),N.recent.length?e.jsx("ul",{className:"stats-recent-list",children:N.recent.map((r,E)=>{const L=Math.max(0,Math.round(Number(r.result_count)||0)),$=Y[r.tab]?r.tab:"search";return e.jsxs("li",{className:"stats-recent-row",children:[e.jsx("span",{className:"stats-recent-time",children:mt(r.created_at)}),e.jsx("span",{className:`stats-tab-badge tab-${$}`,children:Y[$]}),e.jsx("span",{className:"stats-recent-query",children:String(r.query||"").trim()}),e.jsxs("span",{className:L===0?"stats-result-badge zero":"stats-result-badge",children:[L,"건"]})]},r.id??`${r.created_at}-${E}`)})}):e.jsx("p",{className:"stats-panel-empty small",children:"기록된 검색어가 없어요."})]}),e.jsxs("div",{className:"stats-foot",children:[e.jsx("button",{type:"button",className:"btn stats-clear-btn",onClick:U,disabled:z||p||!N.total,children:z?"비우는 중…":"전체 기록 비우기"}),e.jsx("p",{className:"small",children:"검색어·탭·결과 수·시각만 익명으로 저장돼요. 이름·전화번호·기기 정보는 저장하지 않아요."})]})]})]})}const Ie=`-- =====================================================================
--  ㅊㄱㅅ 자료검색 — 회원가입·관리자 승인(members) 설정 SQL
--  사용법: Supabase 대시보드 > 왼쪽 메뉴 SQL Editor > New query >
--          이 파일 내용 전체를 붙여넣고 [Run] 한 번만 누르면 됩니다.
--  여러 번 실행해도 안전하도록 작성했습니다(이미 있으면 건너뜀).
--
--  ⚠️ 실행 전 Supabase 대시보드에서 꼭 확인하세요 (2가지)
--    1) Authentication > Sign In / Providers > User Signups
--         [Allow new users to sign up] = ON   (회원가입 허용)
--    2) Authentication > Sign In / Providers > Email
--         [Confirm email] = OFF                (가입 즉시 로그인·승인 대기)
--
--  ※ 관리자 계정(vmfkznr@gmail.com)은 회원가입·별도 계정 생성 없이
--     기존 계정 그대로 로그인하며 is_admin()으로 즉시 관리자 권한을 받습니다.
--  ※ 110으로 시작하는 7자리 사번(^110[0-9]{4}$)은 가입 트리거에서 자동 승인됩니다
--     (approved_by = 'auto(110)'). 이 규칙은 회원 화면에 표시하지 않습니다.
--  ※ 이 파일을 실행한 뒤에는 schema.sql·search_logs.sql을 다시 실행하지 마세요.
--     (기존의 느슨한 정책으로 되돌아갑니다. 이 파일만 다시 실행하면 됩니다.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) 회원 프로필 표 (비밀번호는 저장하지 않음 — Supabase Auth가 해시로 관리)
-- ---------------------------------------------------------------------
create table if not exists public.user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  emp_id      text        not null unique check (char_length(btrim(emp_id)) > 0),
  name        text        not null,
  status      text        not null default 'pending'
              check (status in ('pending', 'approved', 'rejected', 'suspended')),
  role        text        not null default 'member'
              check (role in ('member', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  approved_at timestamptz,
  approved_by text
);

comment on table public.user_profiles is
  'ㅊㄱㅅ 회원 승인 정보(사번·이름·상태·권한). 비밀번호는 저장하지 않고 Supabase Auth가 해시로 관리합니다.';

create index if not exists user_profiles_status_idx
  on public.user_profiles (status);
create index if not exists user_profiles_created_at_idx
  on public.user_profiles (created_at desc);

-- 수정 시간 자동 갱신 (schema.sql 의 touch_updated_at 재사용)
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_profiles_touch_updated_at on public.user_profiles;
create trigger user_profiles_touch_updated_at
  before update on public.user_profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2) 권한 헬퍼 함수 (security definer — user_profiles RLS를 우회해 안전하게 판별)
--    - is_admin(): 관리자 이메일(vmfkznr@gmail.com)이거나 승인된 admin 프로필
--    - is_approved_member(): 관리자이거나 status = 'approved' 인 회원
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'vmfkznr@gmail.com'
    or exists (
      select 1
      from public.user_profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.status = 'approved'
    );
$$;

create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.user_profiles p
      where p.id = auth.uid()
        and p.status = 'approved'
    );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_approved_member() from public;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_approved_member() to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 3) auth.users 가입 트리거 — 사번 합성 이메일(@cgs-member.local) 또는
--    raw_user_meta_data.emp_id 가 있으면 status='pending' 프로필을 자동 생성
-- ---------------------------------------------------------------------
create or replace function public.handle_new_member_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email  text := lower(coalesce(new.email, ''));
  v_meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_emp_id text := upper(regexp_replace(coalesce(v_meta ->> 'emp_id', ''), '\\s+', '', 'g'));
  v_name   text := btrim(coalesce(v_meta ->> 'name', ''));
  v_status text := 'pending';
  v_approved_at timestamptz := null;
  v_approved_by text := null;
begin
  -- 회원(사번 합성 이메일)이나 emp_id 메타데이터가 있는 가입만 프로필을 만듭니다.
  -- 관리자 이메일(vmfkznr@gmail.com)은 프로필 없이 is_admin()으로 바로 들어옵니다.
  if v_email not like '%@cgs-member.local' and v_emp_id = '' then
    return new;
  end if;

  if v_emp_id = '' then
    v_emp_id := upper(split_part(v_email, '@', 1));
  end if;
  if v_name = '' then
    v_name := v_emp_id;
  end if;

  -- 110으로 시작하는 7자리 사번은 자동 승인합니다. (이 규칙은 회원 화면에 노출하지 않습니다)
  if v_emp_id ~ '^110[0-9]{4}$' then
    v_status := 'approved';
    v_approved_at := now();
    v_approved_by := 'auto(110)';
  end if;

  begin
    insert into public.user_profiles (id, emp_id, name, status, role, approved_at, approved_by)
    values (new.id, v_emp_id, v_name, v_status, 'member', v_approved_at, v_approved_by)
    on conflict (id) do nothing;
  exception
    when unique_violation then
      -- 같은 사번이 이미 있으면 가입 자체를 막지 않고 조용히 넘어갑니다.
      null;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_member on auth.users;
create trigger on_auth_user_created_member
  after insert on auth.users
  for each row execute function public.handle_new_member_user();

-- 이미 가입해 대기 중인 110 사번 회원도 자동 승인 기준에 맞춥니다. (여러 번 실행해도 안전)
update public.user_profiles
   set status = 'approved',
       approved_at = coalesce(approved_at, now()),
       approved_by = coalesce(approved_by, 'auto(110)')
 where status = 'pending'
   and emp_id ~ '^110[0-9]{4}$';

-- ---------------------------------------------------------------------
-- 4) 회원 프로필 RLS
--    - 본인: 자기 행만 조회
--    - 관리자: 전체 조회·수정(승인/거절/정지/복구)·삭제
--    - INSERT는 가입 트리거(security definer)만 수행 (클라이언트 직접 INSERT 불가)
-- ---------------------------------------------------------------------
alter table public.user_profiles enable row level security;

revoke all on public.user_profiles from anon;
grant select, update, delete on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "user_profiles_select_own" on public.user_profiles;
create policy "user_profiles_select_own"
  on public.user_profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "user_profiles_admin_select" on public.user_profiles;
create policy "user_profiles_admin_select"
  on public.user_profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists "user_profiles_admin_update" on public.user_profiles;
create policy "user_profiles_admin_update"
  on public.user_profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "user_profiles_admin_delete" on public.user_profiles;
create policy "user_profiles_admin_delete"
  on public.user_profiles for delete
  to authenticated
  using (public.is_admin());

-- 관리자 본인 행 보호 가드: 본인 계정을 삭제·정지·강등하지 못하게 막습니다.
create or replace function public.protect_own_admin_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and old.id = auth.uid() then
    if tg_op = 'DELETE' then
      raise exception '본인 관리자 계정은 삭제할 수 없어요.';
    end if;
    if new.status <> 'approved' or new.role <> 'admin' then
      raise exception '본인 관리자 계정은 정지하거나 권한을 뺄 수 없어요.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists user_profiles_protect_own_admin on public.user_profiles;
create trigger user_profiles_protect_own_admin
  before update or delete on public.user_profiles
  for each row execute function public.protect_own_admin_profile();

-- ---------------------------------------------------------------------
-- 5) knowledge_items RLS 강화 — 승인된 회원은 읽기만, 쓰기는 관리자만
-- ---------------------------------------------------------------------
alter table public.knowledge_items enable row level security;

revoke all on public.knowledge_items from anon;
grant select on public.knowledge_items to authenticated;
grant insert, update, delete on public.knowledge_items to authenticated;

drop policy if exists "kb_items_public_read" on public.knowledge_items;
drop policy if exists "kb_items_member_read" on public.knowledge_items;
create policy "kb_items_member_read"
  on public.knowledge_items for select
  to authenticated
  using (public.is_approved_member());

drop policy if exists "kb_items_admin_insert" on public.knowledge_items;
create policy "kb_items_admin_insert"
  on public.knowledge_items for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "kb_items_admin_update" on public.knowledge_items;
create policy "kb_items_admin_update"
  on public.knowledge_items for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "kb_items_admin_delete" on public.knowledge_items;
create policy "kb_items_admin_delete"
  on public.knowledge_items for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- 6) kb-images 사진 저장소 쓰기 정책 강화 — 쓰기는 관리자만 (읽기는 공개 유지)
-- ---------------------------------------------------------------------
drop policy if exists "kb_images_admin_insert" on storage.objects;
create policy "kb_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'kb-images' and public.is_admin());

drop policy if exists "kb_images_admin_update" on storage.objects;
create policy "kb_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'kb-images' and public.is_admin())
  with check (bucket_id = 'kb-images' and public.is_admin());

drop policy if exists "kb_images_admin_delete" on storage.objects;
create policy "kb_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'kb-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- 7) search_logs RLS 강화 — 기록(INSERT)은 승인된 회원, 읽기·삭제는 관리자만
-- ---------------------------------------------------------------------
alter table public.search_logs enable row level security;

revoke all on public.search_logs from anon;
revoke all on sequence public.search_logs_id_seq from anon;
grant insert on public.search_logs to authenticated;
grant select, delete on public.search_logs to authenticated;
grant usage, select on sequence public.search_logs_id_seq to authenticated;
revoke update on public.search_logs from authenticated;

drop policy if exists "Anyone can insert search logs" on public.search_logs;
drop policy if exists "Approved members can insert search logs" on public.search_logs;
create policy "Approved members can insert search logs"
  on public.search_logs for insert
  to authenticated
  with check (
    public.is_approved_member()
    and char_length(trim(query)) between 1 and 60
    and tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')
    and result_count >= 0
  );

drop policy if exists "Admin can read search logs" on public.search_logs;
create policy "Admin can read search logs"
  on public.search_logs for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can delete search logs" on public.search_logs;
create policy "Admin can delete search logs"
  on public.search_logs for delete
  to authenticated
  using (public.is_admin());

-- 8) 새 표·함수·정책을 API(PostgREST)가 바로 알아보도록 스키마 캐시를 새로 고칩니다.
notify pgrst, 'reload schema';
`,_t=[{id:"all",label:"전체"},{id:"pending",label:"대기"},{id:"approved",label:"승인"},{id:"other",label:"거절·정지"}],Oe=1e3;async function xt(n){var s;try{if((s=navigator.clipboard)!=null&&s.writeText)return await navigator.clipboard.writeText(n),!0}catch{}try{const i=document.createElement("textarea");i.value=n,i.setAttribute("readonly",""),i.style.position="fixed",i.style.opacity="0",document.body.appendChild(i),i.select();const c=document.execCommand("copy");return document.body.removeChild(i),c}catch{return!1}}function yt({session:n,showToast:s,onPendingCountChange:i}){var L,$;const[c,j]=o.useState([]),[p,m]=o.useState(!0),[x,d]=o.useState(""),[f,b]=o.useState(!1),[h,C]=o.useState("all"),[l,A]=o.useState(null),[z,H]=o.useState(null),y=((L=n==null?void 0:n.user)==null?void 0:L.id)||"",D=(($=n==null?void 0:n.user)==null?void 0:$.email)||"",w=o.useCallback(async()=>{if(!q||!S){m(!1),j([]),b(!1),d("지금은 데모 모드라 회원 정보를 불러오지 않아요.");return}m(!0),d("");const{data:t,error:g}=await S.from(te).select("id, emp_id, name, status, role, created_at, updated_at, approved_at, approved_by").order("created_at",{ascending:!1}).limit(Oe);if(g){Ze(g)?(b(!0),j([]),i==null||i(0)):(b(!1),d(g.message||"회원 정보를 불러오지 못했어요.")),m(!1);return}const _=Array.isArray(t)?t:[];j(_),b(!1),d(""),H(new Date),m(!1),i==null||i(_.filter(R=>R.status==="pending").length)},[i]);o.useEffect(()=>{w()},[w]);const N=o.useMemo(()=>{const t={all:c.length,pending:0,approved:0,other:0};return c.forEach(g=>{g.status==="pending"?t.pending+=1:g.status==="approved"?t.approved+=1:t.other+=1}),t},[c]),P=o.useMemo(()=>h==="all"?c:h==="pending"?c.filter(t=>t.status==="pending"):h==="approved"?c.filter(t=>t.status==="approved"):c.filter(t=>t.status==="rejected"||t.status==="suspended"),[c,h]);async function U(){await xt(Ie)?s==null||s("SQL을 복사했어요. Supabase SQL Editor에 붙여넣고 Run 한 번만 눌러 주세요."):s==null||s("복사하지 못했어요. “SQL 보기”를 열어 직접 복사해 주세요.","error")}async function r(t,g){if(ie(),!(!q||!S)){if(t.id===y&&g!=="approved"){s==null||s("본인 계정은 정지하거나 거절할 수 없어요.","error");return}A(t.id);try{const _={status:g};g==="approved"&&(_.approved_at=t.approved_at||new Date().toISOString(),_.approved_by=t.approved_by||D||null);const{error:R}=await S.from(te).update(_).eq("id",t.id);if(R)throw R;const ne=g==="approved"?t.status==="suspended"?`${t.name}(${t.emp_id}) 회원을 복구했어요.`:`${t.name}(${t.emp_id}) 회원을 승인했어요.`:g==="rejected"?`${t.name}(${t.emp_id}) 회원을 거절했어요.`:g==="suspended"?`${t.name}(${t.emp_id}) 회원을 정지했어요.`:`${t.name}(${t.emp_id}) 회원 상태를 바꿨어요.`;s==null||s(ne),await w()}catch(_){s==null||s((_==null?void 0:_.message)||"회원 상태를 바꾸지 못했어요.","error")}finally{A(null)}}}async function E(t){if(ie(),!q||!S)return;if(t.id===y){s==null||s("본인 계정은 삭제할 수 없어요.","error");return}if(window.confirm(`${t.name}(${t.emp_id}) 회원 정보를 삭제할까요?

삭제하면 회원 목록에서 없어지고 앱을 쓸 수 없어요. 되돌릴 수 없어요.
같은 사번으로 다시 가입 신청하려면 Supabase > Authentication > Users에서 계정도 지워 주세요.`)){A(t.id);try{const{error:_}=await S.from(te).delete().eq("id",t.id);if(_)throw _;s==null||s(`${t.name}(${t.emp_id}) 회원을 삭제했어요.`),await w()}catch(_){s==null||s((_==null?void 0:_.message)||"회원을 삭제하지 못했어요.","error")}finally{A(null)}}}return f?e.jsx("div",{className:"members-wrap",children:e.jsxs("div",{className:"stats-missing",role:"status",children:[e.jsx("span",{className:"stats-missing-badge",children:"user_profiles"}),e.jsxs("p",{className:"stats-missing-title",children:["아직 Supabase에 ",e.jsx("code",{children:"user_profiles"})," 회원 승인 표가 만들어지지 않았어요."]}),e.jsx("p",{className:"small",children:"아래 SQL을 Supabase SQL Editor에서 한 번만 실행하면 회원 승인 기능이 바로 켜져요. 그 전까지 지금 로그인한 관리자는 평소처럼 앱을 쓸 수 있어요."}),e.jsxs("div",{className:"stats-missing-actions",children:[e.jsx("button",{type:"button",className:"btn btn-primary",onClick:U,children:"SQL 복사"}),e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:w,disabled:p,children:p?"새로고침 중…":"새로고침"})]}),e.jsxs("details",{className:"stats-sql-details",children:[e.jsx("summary",{children:"SQL 보기"}),e.jsx("pre",{className:"stats-sql",children:Ie})]})]})}):e.jsxs("div",{className:"members-wrap",children:[e.jsxs("div",{className:"members-summary",role:"group","aria-label":"회원 현황",children:[e.jsxs("div",{className:N.pending?"member-sum-card warn":"member-sum-card",children:[e.jsx("span",{className:"member-sum-label",children:"대기"}),e.jsx("strong",{children:N.pending})]}),e.jsxs("div",{className:"member-sum-card",children:[e.jsx("span",{className:"member-sum-label",children:"승인"}),e.jsx("strong",{children:N.approved})]}),e.jsxs("div",{className:"member-sum-card",children:[e.jsx("span",{className:"member-sum-label",children:"거절·정지"}),e.jsx("strong",{children:N.other})]})]}),e.jsxs("div",{className:"members-toolbar",children:[e.jsx("div",{className:"members-filters",role:"group","aria-label":"상태 필터",children:_t.map(t=>e.jsx("button",{type:"button",className:h===t.id?"members-filter active":"members-filter",onClick:()=>{h!==t.id&&(ie(),C(t.id))},"aria-pressed":h===t.id,children:t.label},t.id))}),e.jsx("button",{type:"button",className:"btn btn-ghost stats-refresh",onClick:w,disabled:p,children:p?"불러오는 중…":"새로고침"})]}),z?e.jsxs("p",{className:"members-updated small",children:[`${String(z.getHours()).padStart(2,"0")}:${String(z.getMinutes()).padStart(2,"0")}:${String(z.getSeconds()).padStart(2,"0")}`," ","기준 · 최근 ",Oe.toLocaleString(),"명까지 표시"]}):null,x?e.jsxs("div",{className:"notice notice-error",role:"alert",children:[e.jsx("p",{children:"회원 정보를 불러오지 못했어요."}),e.jsx("p",{className:"small",children:x}),e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:w,children:"다시 시도"})]}):null,p&&!c.length&&!x?e.jsxs("div",{className:"skeleton-list",children:[e.jsx("div",{className:"skeleton"}),e.jsx("div",{className:"skeleton"})]}):P.length?e.jsx("ul",{className:"member-list",children:P.map(t=>{const g=t.id===y,_=l===t.id;return e.jsxs("li",{className:"member-card",children:[e.jsxs("div",{className:"member-card-top",children:[e.jsxs("div",{className:"member-card-main",children:[e.jsxs("div",{className:"member-card-title",children:[e.jsx("span",{className:"member-name",children:t.name}),t.role==="admin"?e.jsx("span",{className:"member-badge role",children:"관리자"}):null,t.approved_by==="auto(110)"?e.jsx("span",{className:"member-badge auto",children:"자동승인"}):null,g?e.jsx("span",{className:"member-badge me",children:"나"}):null]}),e.jsxs("p",{className:"member-empid",children:["아이디(사번) ",e.jsx("strong",{children:t.emp_id})]}),e.jsxs("p",{className:"small",children:["가입 ",he(t.created_at),t.approved_at?` · 승인 ${he(t.approved_at)}`:""]})]}),e.jsx("span",{className:`member-badge status-${t.status}`,children:Xe(t.status)})]}),e.jsxs("div",{className:"member-actions",children:[t.status==="pending"?e.jsxs(e.Fragment,{children:[e.jsx("button",{type:"button",className:"btn btn-primary member-btn",onClick:()=>r(t,"approved"),disabled:_,children:_?"처리 중…":"승인"}),e.jsx("button",{type:"button",className:"btn btn-ghost member-btn",onClick:()=>r(t,"rejected"),disabled:_,children:"거절"})]}):null,t.status==="approved"?e.jsxs(e.Fragment,{children:[e.jsx("button",{type:"button",className:"btn btn-ghost member-btn",onClick:()=>r(t,"suspended"),disabled:_||g,title:g?"본인 계정은 정지할 수 없어요":void 0,children:"정지"}),e.jsx("button",{type:"button",className:"btn btn-ghost member-btn danger",onClick:()=>E(t),disabled:_||g,title:g?"본인 계정은 삭제할 수 없어요":void 0,children:"삭제"})]}):null,t.status==="rejected"?e.jsxs(e.Fragment,{children:[e.jsx("button",{type:"button",className:"btn btn-primary member-btn",onClick:()=>r(t,"approved"),disabled:_,children:"승인"}),e.jsx("button",{type:"button",className:"btn btn-ghost member-btn danger",onClick:()=>E(t),disabled:_,children:"삭제"})]}):null,t.status==="suspended"?e.jsxs(e.Fragment,{children:[e.jsx("button",{type:"button",className:"btn btn-primary member-btn",onClick:()=>r(t,"approved"),disabled:_,children:"복구"}),e.jsx("button",{type:"button",className:"btn btn-ghost member-btn danger",onClick:()=>E(t),disabled:_||g,children:"삭제"})]}):null]})]},t.id)})}):!p&&!x?e.jsx("div",{className:"members-empty",children:c.length?h==="pending"?"승인 대기 중인 회원이 없어요.":h==="approved"?"승인된 회원이 없어요.":h==="other"?"거절·정지된 회원이 없어요.":"회원이 없어요.":"아직 가입 신청한 회원이 없어요. 회원이 가입 신청하면 여기에 나타나요."}):null]})}function vt({items:n,session:s,loading:i,onSignIn:c,onSignOut:j,onRefresh:p,showToast:m}){var ye;const[x,d]=o.useState(""),[f,b]=o.useState(""),[h,C]=o.useState(!1),[l,A]=o.useState(Ee()),[z,H]=o.useState(!1),[y,D]=o.useState(""),[w,N]=o.useState(null),[P,U]=o.useState(null),[r,E]=o.useState("items"),[L,$]=o.useState(0),[t,g]=o.useState([]),[_,R]=o.useState("idle"),[ne,F]=o.useState(0),B=o.useRef(0),Q=o.useRef(null),ge=o.useRef(null),I=!!(l.lockPassword||l.lockedOriginal);we(!!P,()=>U(null)),we(!!s&&(r==="stats"||r==="members"),()=>E("items")),o.useEffect(()=>{s||E("items")},[s]),o.useEffect(()=>{if(!s||!q||!S)return;let a=!0;return S.from(te).select("id",{count:"exact",head:!0}).eq("status","pending").then(({count:u,error:v})=>{a&&!v&&$(Number(u)||0)}).catch(()=>{}),()=>{a=!1}},[s]),o.useEffect(()=>{I?(B.current+=1,X(),g(a=>a.length?[]:a),F(0),R("skipped")):R(a=>a==="skipped"?"idle":a)},[I]),o.useEffect(()=>()=>{B.current+=1,X()},[]),o.useEffect(()=>{if(!P)return;const a=u=>{u.key==="Escape"&&U(null)};return window.addEventListener("keydown",a),document.body.classList.add("no-scroll"),()=>{window.removeEventListener("keydown",a),document.body.classList.remove("no-scroll")}},[P]),o.useEffect(()=>()=>{y&&y.startsWith("blob:")&&URL.revokeObjectURL(y)},[y]);async function Qe(a){a.preventDefault(),C(!0);try{await c(x,f),b(""),m("로그인했어요.")}catch(u){m((u==null?void 0:u.message)||"로그인하지 못했어요.","error")}finally{C(!1)}}function _e(){B.current+=1,X(),g([]),F(0),R("idle")}async function xe(a){if(!a||I)return;B.current+=1;const u=B.current;X(),R("running"),F(0);try{const v=await ot(a,{onProgress:({progress:V})=>{u===B.current&&typeof V=="number"&&F(V)}});if(u!==B.current||!v)return;g(v.keywords||[]),F(100),R("done")}catch(v){if(u!==B.current)return;console.warn("[OCR] 글자 자동 추출 실패",v),g([]),F(0),R("error")}}function se(){A(Ee()),D(""),_e(),Q.current&&(Q.current.value="")}function Ue(a){var v;const u=(v=a.target.files)==null?void 0:v[0];if(u){if(!u.type.startsWith("image/")){m("이미지 파일만 올릴 수 있어요.","error"),a.target.value="";return}if(u.size>ce*1024*1024){m(`사진은 ${ce}MB 이하만 올릴 수 있어요.`,"error"),a.target.value="";return}y&&y.startsWith("blob:")&&URL.revokeObjectURL(y),D(URL.createObjectURL(u)),g([]),F(0),I?R("skipped"):(R("idle"),xe(u))}}function We(){var v,V;if(I)return;const u=((V=(v=Q.current)==null?void 0:v.files)==null?void 0:V[0])||y;if(!u){m("먼저 사진을 선택해 주세요.","error");return}g([]),F(0),xe(u)}function Ke(a){var u;g([]),F(0),B.current+=1,X(),R(oe(a)?"skipped":"idle"),oe(a)?(A({id:a.id,title:a.title||"",tags:(a.tags||[]).join(", "),body:"",image_url:null,lockPassword:"",lockedOriginal:a.body}),D("")):(A({id:a.id,title:a.title||"",tags:(a.tags||[]).join(", "),body:a.body||"",image_url:a.image_url||null,lockPassword:"",lockedOriginal:null}),D(a.image_url||"")),Q.current&&(Q.current.value=""),(u=ge.current)==null||u.scrollIntoView({behavior:"smooth",block:"start"})}async function He(a){var je,ve;a.preventDefault();const u=l.title.trim();if(!u){m("제목을 입력해 주세요.","error");return}const v=l.lockPassword,V=!!l.lockedOriginal;H(!0);try{const W=(ve=(je=Q.current)==null?void 0:je.files)==null?void 0:ve[0],Ne=$e(le(l.tags),v?[]:t);let K;if(v){let k=null;if(W){const M=await Ae(W,1600,.82);k=await T(M)}else if(y&&y.startsWith("data:"))k=y;else if(y&&y.startsWith("blob:")){const M=await(await fetch(y)).blob();k=await T(M)}else if(l.image_url)try{const M=await fetch(l.image_url);M.ok&&(k=await T(await M.blob()))}catch{}const O=await Te({body:l.body.trim(),imageDataUrl:k},v);K={title:u,tags:$e(le(l.tags),[]),body:O,image_url:null}}else if(V)K={title:u,tags:Ne,body:l.lockedOriginal,image_url:null};else{let k=l.image_url;if(W){const O=await Ae(W,q?1600:1e3,.82);if(q){const M=`items/${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`,{error:ke}=await S.storage.from(ee).upload(M,O,{contentType:"image/jpeg",cacheControl:"31536000",upsert:!1});if(ke)throw new Error(`사진 업로드에 실패했어요: ${ke.message}`);const{data:re}=S.storage.from(ee).getPublicUrl(M);k=(re==null?void 0:re.publicUrl)||null}else k=await T(O)}K={title:u,tags:Ne,body:l.body.trim(),image_url:k||null}}if(l.id){if(q){const{error:k}=await S.from(de).update(K).eq("id",l.id);if(k)throw k;const O=ue(l.image_url),M=ue(K.image_url);O&&O!==M&&await S.storage.from(ee).remove([O])}else{const k=pe().map(O=>O.id===l.id?{...O,...K}:O);me(k)}m("자료를 수정했어요.")}else{if(q){const{error:k}=await S.from(de).insert(K);if(k)throw k}else{const k=[{id:`demo-${Date.now()}`,created_at:new Date().toISOString(),...K},...pe()];me(k)}m(v?"자료를 잠금 등록했어요.":"자료를 등록했어요.")}se(),await p()}catch(W){m((W==null?void 0:W.message)||"저장하는 중에 문제가 생겼어요.","error")}finally{H(!1)}}async function Ve(a){if(window.confirm(`“${a.title}” 자료를 삭제할까요?
삭제하면 되돌릴 수 없어요.`)){N(a.id);try{if(q){const{error:u}=await S.from(de).delete().eq("id",a.id);if(u)throw u;const v=ue(a.image_url);v&&await S.storage.from(ee).remove([v])}else me(pe().filter(u=>u.id!==a.id));l.id===a.id&&se(),m("삭제했어요."),await p()}catch(u){m((u==null?void 0:u.message)||"삭제하지 못했어요.","error")}finally{N(null)}}}if(!s)return e.jsx("section",{className:"pane",children:e.jsxs("div",{className:"login-card",children:[e.jsxs("div",{className:"login-head",children:[e.jsx("div",{className:"login-badge",children:e.jsx(Ye,{})}),e.jsx("h2",{children:"관리자 로그인"}),e.jsx("p",{className:"small",children:"자료를 등록·수정·삭제할 수 있는 관리자 전용 화면이에요."})]}),e.jsxs("form",{onSubmit:Qe,className:"stack",children:[e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"이메일"}),e.jsx("input",{type:"email",value:x,onChange:a=>d(a.target.value),placeholder:"admin@example.com",autoComplete:"username",inputMode:"email",required:!0})]}),e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"비밀번호"}),e.jsx("input",{type:"password",value:f,onChange:a=>b(a.target.value),placeholder:q?"비밀번호":"데모 모드에서는 아무 값이나 괜찮아요",autoComplete:"current-password",required:!0})]}),e.jsx("button",{type:"submit",className:"btn btn-primary",disabled:h,children:h?"로그인 중…":"로그인"})]}),e.jsx("p",{className:"hint",children:q?"관리자 계정은 Supabase > Authentication > Users 에서 직접 만들어 주세요. (README 3-5단계)":"지금은 데모 모드예요. 아무 이메일/비밀번호로 로그인해 등록 화면을 미리 써 볼 수 있고, 등록한 자료는 이 브라우저에만 저장돼요."})]})});const ae=e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"admin-head",children:[e.jsxs("div",{children:[e.jsxs("p",{className:"admin-who",children:[((ye=s.user)==null?void 0:ye.email)||"관리자"," 님"]}),e.jsxs("p",{className:"small",children:["등록된 자료 ",n.length,"건"]})]}),e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:()=>{E("items"),j()},children:"로그아웃"})]}),e.jsxs("div",{className:"admin-switch",role:"tablist","aria-label":"관리자 화면",children:[e.jsx("button",{type:"button",role:"tab","aria-selected":r==="items",className:r==="items"?"admin-switch-btn active":"admin-switch-btn",onClick:()=>E("items"),children:"자료 관리"}),e.jsxs("button",{type:"button",role:"tab","aria-selected":r==="members",className:r==="members"?"admin-switch-btn active":"admin-switch-btn",onClick:()=>E("members"),children:["회원 승인",L>0?e.jsx("span",{className:"admin-switch-badge","aria-label":`승인 대기 ${L}명`,children:L}):null]}),e.jsx("button",{type:"button",role:"tab","aria-selected":r==="stats",className:r==="stats"?"admin-switch-btn active":"admin-switch-btn",onClick:()=>E("stats"),children:"검색어 통계"})]})]});return r==="stats"?e.jsxs("section",{className:"pane",children:[ae,e.jsx(gt,{showToast:m})]}):r==="members"?e.jsxs("section",{className:"pane",children:[ae,e.jsx(yt,{session:s,showToast:m,onPendingCountChange:$})]}):e.jsxs("section",{className:"pane",children:[ae,e.jsxs("form",{ref:ge,className:"editor",onSubmit:He,children:[e.jsxs("div",{className:"editor-head",children:[e.jsx("h2",{children:l.id?"자료 수정":"새 자료 등록"}),l.id?e.jsx("button",{type:"button",className:"link-btn",onClick:se,children:"새 자료로 바꾸기"}):null]}),e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"제목 *"}),e.jsx("input",{type:"text",value:l.title,onChange:a=>A({...l,title:a.target.value}),placeholder:"예: WiFi 7 공유기 설치 정리",maxLength:120,required:!0})]}),e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"키워드 (쉼표로 구분)"}),e.jsx("input",{type:"text",value:l.tags,onChange:a=>A({...l,tags:a.target.value}),placeholder:"예: WiFi7, 공유기, 설치"}),l.tags.trim()?e.jsx("span",{className:"tag-preview",children:le(l.tags).map(a=>e.jsxs("span",{className:"tag tag-static",children:["#",a]},a))}):null]}),e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"본문"}),e.jsx("textarea",{value:l.body,onChange:a=>A({...l,body:a.target.value}),placeholder:l.lockedOriginal?"잠긴 자료예요. 잠금을 새로 걸려면 본문을 다시 입력하고 새 열람 비밀번호를 넣어 주세요.":"자료 내용을 붙여넣거나 입력하세요. 검색은 제목·키워드·본문 전체에서 찾아요.",rows:7})]}),e.jsxs("label",{className:"field",children:[e.jsx("span",{children:"열람 비밀번호 (선택)"}),e.jsx("input",{type:"text",value:l.lockPassword,onChange:a=>A({...l,lockPassword:a.target.value}),placeholder:"비워 두면 누구나 볼 수 있어요",autoComplete:"off",spellCheck:"false"}),e.jsxs("span",{className:"field-help",children:["비밀번호를 넣으면 본문과 사진을 암호화해 잠가요. 검색은 제목·키워드로만 되고, 비밀번호를 아는 사람만 열람할 수 있어요.",l.lockedOriginal?" (지금 잠긴 자료 — 비워 두면 기존 내용 그대로 유지)":""]})]}),e.jsxs("div",{className:"field",children:[e.jsx("span",{children:"사진 (선택)"}),e.jsxs("div",{className:"upload-row",children:[e.jsx("div",{className:"upload-preview",children:y?e.jsx("img",{src:y,alt:"올릴 사진 미리보기"}):e.jsx(Le,{})}),e.jsxs("div",{className:"upload-actions",children:[e.jsx("input",{ref:Q,type:"file",accept:"image/*",onChange:Ue,id:"photo-input",className:"file-input"}),e.jsx("label",{htmlFor:"photo-input",className:"btn btn-ghost",children:"사진 선택"}),y&&!I?e.jsx("button",{type:"button",className:"btn btn-ghost",onClick:We,disabled:_==="running",children:"사진 글자 다시 읽기"}):null,y?e.jsx("button",{type:"button",className:"link-btn",onClick:()=>{y.startsWith("blob:")&&URL.revokeObjectURL(y),D(""),A({...l,image_url:null}),_e(),Q.current&&(Q.current.value="")},children:"사진 빼기"}):null,e.jsxs("p",{className:"small",children:["큰 사진은 자동으로 줄여서 올려요 (최대 ",ce,"MB)"]})]})]}),e.jsxs("div",{className:"ocr-panel",children:[I?e.jsx("p",{className:"ocr-note ocr-note-muted",role:"status",children:nt}):null,!I&&_==="running"?e.jsxs("p",{className:"ocr-note ocr-note-running",role:"status",children:[e.jsx("span",{className:"ocr-spinner","aria-hidden":"true"}),"사진 속 글자 읽는 중... ",ne,"%"]}):null,!I&&_==="done"&&t.length>0?e.jsxs("p",{className:"ocr-note ocr-note-done",role:"status",children:["자동 추출 키워드 ",t.length,"개 추가됨"]}):null,!I&&_==="done"&&t.length===0?e.jsx("p",{className:"ocr-note ocr-note-muted",role:"status",children:"사진에서 찾을 만한 글자가 없었어요. 직접 키워드를 입력해 주세요."}):null,!I&&_==="error"?e.jsx("p",{className:"ocr-note ocr-note-error",role:"status",children:tt}):null,!I&&t.length>0?e.jsxs("div",{className:"ocr-keywords",children:[e.jsxs("div",{className:"ocr-keywords-head",children:[e.jsx("span",{className:"small",children:"자동 추출 키워드 — 눌러서 빼기 (저장할 때 키워드에 함께 들어가요)"}),e.jsx("button",{type:"button",className:"link-btn",onClick:()=>g([]),children:"모두 지우기"})]}),e.jsx("div",{className:"tag-preview ocr-tag-list",children:t.map(a=>e.jsxs("button",{type:"button",className:"tag ocr-tag",onClick:()=>g(u=>u.filter(v=>v!==a)),"aria-label":`${a} 키워드 빼기`,title:"눌러서 이 키워드 빼기",children:["#",a,e.jsx("span",{className:"ocr-tag-x","aria-hidden":"true",children:"×"})]},a))})]}):null]})]}),e.jsx("button",{type:"submit",className:"btn btn-primary",disabled:z,children:z?"저장 중…":l.id?"수정 저장":"등록하기"})]}),e.jsxs("div",{className:"admin-list-head",children:[e.jsx("h2",{children:"등록된 자료"}),e.jsx("button",{type:"button",className:"link-btn",onClick:p,disabled:i,children:"새로고침"})]}),i?e.jsx("div",{className:"skeleton-list",children:e.jsx("div",{className:"skeleton"})}):n.length?e.jsx("ul",{className:"admin-list",children:n.map(a=>e.jsxs("li",{className:"admin-item",children:[e.jsx("button",{type:"button",className:"admin-thumb",onClick:()=>a.image_url?U(a.image_url):null,"aria-label":a.image_url?"사진 크게 보기":"사진 없음",children:a.image_url?e.jsx("img",{src:a.image_url,alt:"",loading:"lazy",decoding:"async"}):e.jsx(Le,{})}),e.jsxs("div",{className:"admin-item-main",children:[e.jsxs("p",{className:"admin-item-title",children:[oe(a)?"🔒 ":"",a.title]}),e.jsxs("p",{className:"small",children:[(a.tags||[]).map(u=>`#${u}`).join(" ")," ",he(a.created_at)]})]}),e.jsxs("div",{className:"admin-item-actions",children:[e.jsx("button",{type:"button",className:"link-btn",onClick:()=>Ke(a),children:"수정"}),e.jsx("button",{type:"button",className:"link-btn danger",onClick:()=>Ve(a),disabled:w===a.id,children:w===a.id?"삭제 중…":"삭제"})]})]},a.id))}):e.jsx("p",{className:"empty small",children:"아직 등록된 자료가 없어요. 위에서 첫 자료를 등록해 보세요."}),P?e.jsx(Je,{src:P,alt:"자료 사진 크게 보기",onClose:()=>U(null)}):null]})}export{vt as default};
