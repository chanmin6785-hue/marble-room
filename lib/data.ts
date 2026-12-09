export type Tile = { id:number; name:string; flag:string; type:'city'|'special'|'key'; price:number; cost:number[]; rent:number[]; special?:string; verified?:boolean };
// Money is stored as integer KRW. Values are transcribed facts, not generated prices.
// Sources and unresolved discrepancies are exposed in the in-game source panel.
const city = (id:number,name:string,flag:string,price:number,cost:number[],rent:number[],verified=false):Tile => ({id,name,flag,type:'city',price:price*10000,cost:cost.map(x=>x*10000),rent:rent.map(x=>x*10000),verified});
const special=(id:number,name:string,flag:string,kind:string):Tile=>({id,name,flag,type:kind==='key'?'key':'special',special:kind,price:0,cost:[],rent:[],verified:true});
export const BOARD:Tile[]=[
 special(0,'출발','✦','start'),city(1,'타이베이','🇹🇼',5,[5,15,25],[.2,1,3,9,25]),special(2,'황금열쇠','⚿','key'),
 city(3,'베이징','🇨🇳',8,[5,15,25],[.4,2,6,18,45]),city(4,'마닐라','🇵🇭',8,[5,15,25],[.4,2,6,18,45]),city(5,'제주도','🇰🇷',20,[],[30]),
 city(6,'싱가포르','🇸🇬',10,[5,15,25],[.6,3,9,27,55],true),special(7,'황금열쇠','⚿','key'),city(8,'카이로','🇪🇬',10,[5,15,25],[.6,3,9,27,55]),city(9,'이스탄불','🇹🇷',12,[5,15,25],[.8,4,10,30,60]),special(10,'무인도','🏝','island'),
 city(11,'아테네','🇬🇷',14,[10,30,50],[1,5,15,45,75]),special(12,'황금열쇠','⚿','key'),city(13,'코펜하겐','🇩🇰',16,[10,30,50],[1.2,6,18,50,90]),city(14,'스톡홀름','🇸🇪',16,[10,30,50],[1.2,6,18,50,90]),city(15,'콩코드','✈',20,[],[30]),city(16,'베른','🇨🇭',18,[10,30,50],[1.4,7,20,55,95]),special(17,'황금열쇠','⚿','key'),city(18,'베를린','🇩🇪',18,[10,30,50],[1.4,7,20,55,95]),city(19,'오타와','🇨🇦',20,[10,30,50],[1.6,8,22,60,100]),special(20,'복지기금 수령','🎁','fund'),
 city(21,'부에노스아이레스','🇦🇷',22,[15,40,75],[1.8,9,25,70,105]),special(22,'황금열쇠','⚿','key'),city(23,'상파울루','🇧🇷',24,[15,45,75],[2,10,30,75,110]),city(24,'시드니','🇦🇺',24,[15,45,75],[2,10,30,75,110]),city(25,'부산','🇰🇷',50,[],[60]),city(26,'하와이','🇺🇸',26,[15,45,75],[2.2,11,33,80,115]),city(27,'리스본','🇵🇹',26,[15,45,75],[2.2,11,33,80,115]),city(28,'퀸 엘리자베스','🚢',30,[],[25]),city(29,'마드리드','🇪🇸',28,[15,45,75],[2.4,12,36,85,120]),special(30,'우주여행','🚀','space'),
 city(31,'도쿄','🇯🇵',30,[20,60,100],[2.6,13,39,90,127]),city(32,'컬럼비아호','🛸',45,[],[40]),city(33,'파리','🇫🇷',32,[20,60,100],[2.8,15,45,100,140]),city(34,'로마','🇮🇹',32,[20,60,100],[2.8,15,45,100,140]),special(35,'황금열쇠','⚿','key'),city(36,'런던','🇬🇧',35,[20,60,100],[3.5,17,50,110,150]),city(37,'뉴욕','🇺🇸',35,[20,60,100],[3.5,17,50,110,150]),special(38,'사회복지기금','🤝','donate'),city(39,'서울','🇰🇷',100,[],[200])
];
export type KeyCard={id:number;name:string;kind:string;value?:number;target?:number;via?:number;rates?:number[]};
// Card numbering follows the photographed Classic set discussed at whoeye.tistory.com/12.
export const KEYS:KeyCard[]=[
 {id:1,name:'병원비',kind:'pay',value:50000},{id:2,name:'복권 당첨',kind:'gain',value:200000},{id:3,name:'무인도 탈출권',kind:'escape'},{id:4,name:'무인도로',kind:'island'},
 {id:5,name:'파티 초대권',kind:'talent'},{id:6,name:'제주도 관광',kind:'move',target:5},{id:7,name:'과속운전 벌금',kind:'pay',value:50000},{id:8,name:'해외 유학',kind:'pay',value:100000},{id:9,name:'연금',kind:'gain',value:50000},{id:10,name:'뒤로 세 칸',kind:'back',value:3},
 {id:11,name:'고속도로',kind:'move',target:0},{id:12,name:'자동차 경주 우승',kind:'gain',value:100000},{id:13,name:'우대권',kind:'pass'},{id:14,name:'항공여행',kind:'travel',via:15,target:1},
 {id:15,name:'건물 수리비',kind:'tax',rates:[30000,60000,100000]},{id:16,name:'방범비',kind:'tax',rates:[10000,30000,50000]},{id:17,name:'유람선 여행',kind:'travel',via:28,target:3},{id:18,name:'부산 관광',kind:'move',target:25},
 {id:19,name:'생일 축하',kind:'birthday',value:10000},{id:20,name:'장학금',kind:'gain',value:100000},{id:21,name:'정기 종합소득세',kind:'tax',rates:[30000,100000,150000]},{id:22,name:'노벨평화상',kind:'gain',value:300000},{id:23,name:'서울 관광',kind:'move',target:39},
 {id:24,name:'반액대매출',kind:'half'},{id:25,name:'우주여행 초청장',kind:'space'},{id:26,name:'우대권',kind:'pass'},{id:27,name:'세계일주',kind:'world'},{id:28,name:'뒤로 두 칸',kind:'back',value:2},{id:29,name:'복지기금 배당',kind:'move',target:20},{id:30,name:'반액대매출',kind:'half'}
];
export const SOURCES=[
 {title:'씨앗사 공식 제품·판본',url:'https://www.bluemarble1982.com/boardgame',level:'제조사',note:'클래식 기준. 프렌즈·패밀리·탐험대·우주여행판 데이터는 혼합하지 않았습니다.'},
 {title:'씨앗사 설명서 원 게시 위치',url:'https://blog.naver.com/bmcreaart/221089067964',level:'제조사 게시 위치',note:'원 게시물은 현재 직접 열람하지 못했습니다. 아래 재배포된 씨앗사 설명서 PDF를 확인했습니다.'},
 {title:'씨앗사 설명서 PDF 재배포본',url:'https://blog.jokerx04.com/330',level:'제조사 설명서 재배포',note:'준비 자금 293만원(2인 586만원), 전·후반전, 월급20만원, 대출 1회·100만원·3바퀴, 무인도3회, 우주여행료20만원을 확인했습니다.'},
 {title:'클래식 실물·설명서 촬영',url:'https://whoeye.tistory.com/10',level:'실물 사진·블로그',note:'싱가포르 증서의 건설비와 통행료 표, 설명서 내용을 사진으로 대조했습니다.'},
 {title:'클래식 황금열쇠 30장 목록',url:'https://whoeye.tistory.com/12',level:'2차 자료',note:'카드별 효과·번호·중복 수량의 기준. 생일축하금은 이 목록의 1만원을 채택했습니다. 다른 자료의 1천원과 차이가 있어 공식 카드 원본 확인이 남아 있습니다.'},
 {title:'증서 29장 금액표',url:'https://d.namu.moe/w/부루마불/주요%20카드',level:'2차 자료',note:'증서 금액 보완. 전체 실물 증서와 대조한 상태는 아닙니다. 특히 도쿄 호텔127만원, 타이베이 빌딩9만원은 이 표 기준이며 공식 원본 재확인이 필요합니다.'},
 {title:'윙보드게임 규칙 정리',url:'https://www.wingboardgame.com/2022/01/blog-post_28.html',level:'설명서 대조용 2차 자료',note:'2026-12-09 제조사 설명서 재배포본과 전후반전·추가 건설·반액대매출·우주여행·무인도 규칙을 재대조했습니다.'},
 {title:'윙보드게임 규칙 영상',url:'https://www.youtube.com/watch?v=I4Trizug2JM',level:'설명 영상',note:'영상·설명란을 조사했습니다. 재생 내용을 전부 검증한 것으로 표시하지 않습니다.'}
];
export const RULE_NOTES=[
 '사용자 지정 규칙: 전·후반 공통 제한 대신, 각자 첫 땅을 취득한 뒤 한 바퀴(순방향 순이동 40칸)를 완주하면 건설과 통행료 수령이 열립니다. 이후 산 땅에도 해금 상태가 적용됩니다.',
 '구입 전 이동은 포함하지 않습니다. 뒤로 이동하면 미완주 진행도가 줄고, 무인도로 강제 이동하는 거리는 세지 않습니다. 우주여행·세계일주 등의 순방향 이동은 포함하며, 한 번 해금되면 뒤로 이동해도 다시 잠기지 않습니다.',
 '선택게임: 시작 자금에 100만원을 더하고 순서대로 증서를 구입합니다. 서울은 마지막 경매로 구입합니다.',
 '월급20만원은 출발 통과·도착 시 지급합니다. 더블은 추가 굴림이며 연속 더블3회 무인도 규칙은 넣지 않았습니다.',
 '무인도에서는 3번 쉽니다. 탈출 더블이 나오면 그 주사위로 이동하지 않고 다시 굴립니다. 대출은 다른 1명의 동의가 필요하고 3바퀴 안에 갚습니다.',
 '온라인 진행 보완: 선은 입장 순서, 선택게임 증서 선택은 1→2→3→4→4→3→2→1처럼 왕복하여 1장씩, 경매는 표시가격에 구입 희망자를 받고 주사위로 우선권을 정합니다. 증서 배분을 마치면 바로 이동을 시작합니다. 건설·통행료는 개인별 완주 조건을 따릅니다.',
 '건설은 개인별 한 바퀴 조건 해금 후 자기 차례 동안 가능합니다. 말의 위치와 관계없으며, 도착 후에도 차례를 넘기기 전까지 건설·매각할 수 있습니다. 납부·동의 요청은 먼저 해결해야 합니다.',
 '통행료는 주인의 한 바퀴 조건이 해금된 땅을 방문할 때마다 새로 계산합니다. 우주여행·카드의 교통수단 통행료에도 주인의 해금 조건을 적용합니다. 현금이 충분하고 우대권이 없으면 즉시 자동 정산하며, 우대권이 있거나 현금이 부족하면 납부 화면에서 해결합니다. 한 번 지불했다고 다음 방문이 면제되지는 않습니다.',
 '황금열쇠 반액대매출은 전·후반 모두 유효합니다. 실제 건물을 포함하여 가장 비싼 부동산을 반액으로 매각합니다.',
 '주사위는 서버에서 각각 독립적으로 1~6을 추첨합니다. 각 순서 있는 눈 조합의 확률은 1/36이며, 합계 2~12의 확률은 같지 않습니다.',
 '온라인 진행 보완: 건물이 있으면 해당 건물 통행료를 합산하며 대지료는 더하지 않습니다. 건물은 한 도시에 별장2·빌딩1·호텔1까지, 전체 수량은 별장30·빌딩18·호텔21입니다.',
 '온라인 진행 보완: 파산한 사람의 증서는 은행으로 반환합니다. 기한이 지난 대출은 즉시 상환하며, 시간 종료 시 현금+증서 표시가격+건물 구입가−대출 잔액으로 순위를 정합니다.',
 '공식 설명서와 공개 2차 자료를 대조한 비공식 베타입니다. 모든 데이터의 공식 원본 검증을 완료한 버전은 아닙니다. 출처와 자료 간 차이를 확인한 뒤 시작해 주세요.'
];
export const money=(n:number)=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1}).format(n/10000)+'만원';
