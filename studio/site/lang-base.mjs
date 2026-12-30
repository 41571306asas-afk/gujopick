// 모든 홈페이지에 똑같이 나오는 글(단추, 문의 양식, 상담창, 결제 안내)의 번역. 사람이 한 번 적어 두고 함께 쓴다.
// 한 줄에 하나: 한국어|영어|일본어|중국어 간체|중국어 번체. {0} 은 화면이 끼워 넣는 이름이나 숫자 자리다.
const ROWS=`
영업시간은 어떻게 되나요?|What are your opening hours?|営業時間を教えてください。|请问营业时间是几点到几点？|請問營業時間是幾點到幾點？
주차할 수 있나요?|Is there parking?|駐車場はありますか？|可以停车吗？|可以停車嗎？
예약해야 하나요?|Do I need a reservation?|予約は必要ですか？|需要预约吗？|需要預約嗎？
위|Top|上|上方|上方
비워 두세요|Leave this empty|空欄のままにしてください|请留空|請留空
게시 후 접수할 수 있습니다|Available after publishing|公開後に受け付けます|发布后可提交|發布後可送出
배너|Banner|バナー|横幅|橫幅
원| KRW|ウォン|韩元|韓元
전화|Call|電話|电话|電話
전화하기|Call us|電話する|拨打电话|撥打電話
전화 상담|Call us|電話で相談|电话咨询|電話諮詢
전화 {0}|Tel {0}|電話 {0}|电话 {0}|電話 {0}
연락처|Phone number|電話番号|联系电话|聯絡電話
대표 연락처|Phone|電話番号|联系电话|聯絡電話
이름|Name|お名前|姓名|姓名
성함|Name|お名前|姓名|姓名
이메일|Email|メール|电子邮箱|電子信箱
주소|Address|住所|地址|地址
위치|Location|場所|位置|位置
오시는 길|Getting here|アクセス|交通指南|交通指南
길찾기|Directions|道順を見る|查看路线|查看路線
지도 보기|View map|地図を見る|查看地图|查看地圖
지도에서 보기|View on map|地図で見る|在地图上查看|在地圖上查看
네이버 지도로 길찾기|Directions (Naver Map)|道順（NAVERマップ）|路线（NAVER地图）|路線（NAVER地圖）
카카오맵|KakaoMap|KakaoMap|KakaoMap|KakaoMap
네이버 플레이스|Naver Place|NAVERプレイス|NAVER Place|NAVER Place
카카오톡|KakaoTalk|カカオトーク|KakaoTalk|KakaoTalk
카카오톡 상담|Chat on KakaoTalk|カカオトークで相談|KakaoTalk咨询|KakaoTalk諮詢
인스타그램|Instagram|Instagram|Instagram|Instagram
유튜브|YouTube|YouTube|YouTube|YouTube
유튜브에서 보기|Watch on YouTube|YouTubeで見る|在YouTube观看|在YouTube觀看
블로그|Blog|ブログ|博客|部落格
팔로우|Follow us|フォロー|关注我们|追蹤我們
구매 페이지|Shop page|購入ページ|购买页面|購買頁面
예약 페이지|Booking page|予約ページ|预约页面|預約頁面
영업시간|Hours|営業時間|营业时间|營業時間
운영시간|Hours|営業時間|营业时间|營業時間
영업시간 {0}|Hours {0}|営業時間 {0}|营业时间 {0}|營業時間 {0}
휴무일|Days off|定休日|休息日|公休日
정기휴무|Days off|定休日|固定休息|固定公休
휴무|Closed|定休日|休息|公休
휴무 {0}|Closed {0}|定休日 {0}|休息日 {0}|公休日 {0}
연중무휴|Open every day|年中無休|全年无休|全年無休
평일|Weekdays|平日|工作日|平日
주말|Weekends|土日|周末|週末
공휴일|Public holidays|祝日|公共假日|國定假日
매일|Every day|毎日|每天|每天
오전|AM|午前|上午|上午
오후|PM|午後|下午|下午
저녁|Evening|夜|晚上|晚上
매주 월요일|Closed Mondays|毎週月曜日定休|每周一休息|每週一公休
휴무 매주 월요일|Closed Mondays|毎週月曜日定休|每周一休息|每週一公休
매주 월요일 휴무|Closed Mondays|毎週月曜日定休|每周一休息|每週一公休
월요일 휴무|Closed Mondays|月曜日定休|周一休息|週一公休
매주 화요일|Closed Tuesdays|毎週火曜日定休|每周二休息|每週二公休
휴무 매주 화요일|Closed Tuesdays|毎週火曜日定休|每周二休息|每週二公休
매주 화요일 휴무|Closed Tuesdays|毎週火曜日定休|每周二休息|每週二公休
화요일 휴무|Closed Tuesdays|火曜日定休|周二休息|週二公休
매주 수요일|Closed Wednesdays|毎週水曜日定休|每周三休息|每週三公休
휴무 매주 수요일|Closed Wednesdays|毎週水曜日定休|每周三休息|每週三公休
매주 수요일 휴무|Closed Wednesdays|毎週水曜日定休|每周三休息|每週三公休
수요일 휴무|Closed Wednesdays|水曜日定休|周三休息|週三公休
매주 목요일|Closed Thursdays|毎週木曜日定休|每周四休息|每週四公休
휴무 매주 목요일|Closed Thursdays|毎週木曜日定休|每周四休息|每週四公休
매주 목요일 휴무|Closed Thursdays|毎週木曜日定休|每周四休息|每週四公休
목요일 휴무|Closed Thursdays|木曜日定休|周四休息|週四公休
매주 금요일|Closed Fridays|毎週金曜日定休|每周五休息|每週五公休
휴무 매주 금요일|Closed Fridays|毎週金曜日定休|每周五休息|每週五公休
매주 금요일 휴무|Closed Fridays|毎週金曜日定休|每周五休息|每週五公休
금요일 휴무|Closed Fridays|金曜日定休|周五休息|週五公休
매주 토요일|Closed Saturdays|毎週土曜日定休|每周六休息|每週六公休
휴무 매주 토요일|Closed Saturdays|毎週土曜日定休|每周六休息|每週六公休
매주 토요일 휴무|Closed Saturdays|毎週土曜日定休|每周六休息|每週六公休
토요일 휴무|Closed Saturdays|土曜日定休|周六休息|週六公休
매주 일요일|Closed Sundays|毎週日曜日定休|每周日休息|每週日公休
휴무 매주 일요일|Closed Sundays|毎週日曜日定休|每周日休息|每週日公休
매주 일요일 휴무|Closed Sundays|毎週日曜日定休|每周日休息|每週日公休
일요일 휴무|Closed Sundays|日曜日定休|周日休息|週日公休
월|Mon|月|周一|週一
화|Tue|火|周二|週二
수|Wed|水|周三|週三
목|Thu|木|周四|週四
금|Fri|金|周五|週五
토|Sat|土|周六|週六
평일 {0}|Weekdays {0}|平日 {0}|工作日 {0}|平日 {0}
매일 {0}|Daily {0}|毎日 {0}|每天 {0}|每天 {0}
문의|Contact|お問い合わせ|咨询|諮詢
문의하기|Contact us|お問い合わせ|联系我们|聯絡我們
문의 남기기|Send a message|お問い合わせを送る|留言咨询|留言諮詢
문의 보내기|Send message|送信する|发送咨询|送出諮詢
문의 내용|Message|お問い合わせ内容|咨询内容|諮詢內容
남기실 말씀|Message|メッセージ|留言|留言
문의와 바로가기|Contact and links|お問い合わせとリンク|咨询与快捷链接|諮詢與快速連結
문의 접수|Contact form|お問い合わせ受付|在线咨询|線上諮詢
빠른 문의|Quick contact|かんたんお問い合わせ|快速咨询|快速諮詢
{0} 문의|{0} – Contact|{0} お問い合わせ|{0}咨询|{0}諮詢
{0} 문의하기|Ask about {0}|{0}について問い合わせる|咨询{0}|諮詢{0}
이 {0} 문의하기|Ask about this|この内容で問い合わせる|咨询此项目|諮詢此項目
{0} 보내기|Send|送信する|发送|送出
보내기|Send|送信|发送|傳送
보내는 중입니다.|Sending…|送信中です。|正在发送……|傳送中……
확인|OK|確認|确定|確定
취소|Cancel|キャンセル|取消|取消
닫기|Close|閉じる|关闭|關閉
접기|Show less|閉じる|收起|收合
전체 보기|View all|すべて見る|查看全部|查看全部
더 보기|Show more|もっと見る|查看更多|查看更多
자세히 보기|Learn more|詳しく見る|查看详情|查看詳情
둘러보기|Browse|見てみる|浏览|瀏覽
바로가기|Quick links|クイックリンク|快捷链接|快速連結
빠른 메뉴|Quick menu|クイックメニュー|快捷菜单|快速選單
빠른 이동|Quick menu|クイックメニュー|快捷菜单|快速選單
주요 메뉴|Main menu|メインメニュー|主菜单|主選單
메뉴 열기|Open menu|メニューを開く|打开菜单|開啟選單
메뉴 닫기|Close menu|メニューを閉じる|关闭菜单|關閉選單
화면 이동|Page navigation|ページ移動|页面导航|頁面導覽
{0}번째 화면|Section {0}|{0}番目の画面|第{0}屏|第{0}個畫面
본문으로 바로가기|Skip to content|本文へ移動|跳到正文|跳至主要內容
맨 위로|Back to top|トップへ戻る|返回顶部|回到頂端
홈|Home|ホーム|首页|首頁
전체|All|すべて|全部|全部
기타|Other|その他|其他|其他
선택|Select|選択|选择|選擇
분류|Category|カテゴリー|分类|分類
지역|Area|エリア|地区|地區
검색|Search|検索|搜索|搜尋
상품 검색|Search products|商品を検索|搜索商品|搜尋商品
찾는 항목이 없습니다. 문의해 주시면 안내해 드립니다.|Nothing matched. Contact us and we’ll help you find it.|該当する項目がありません。お問い合わせください。|没有找到相关项目，欢迎向我们咨询。|找不到相關項目，歡迎向我們諮詢。
지점 안내|Branches|店舗案内|门店信息|門市資訊
이 지역에는 아직 지점이 없습니다.|No branches in this area yet.|このエリアにはまだ店舗がありません。|该地区暂无门店。|此地區尚無門市。
고객센터|Customer support|お客様サポート|客服中心|客服中心
자주 묻는 질문|FAQ|よくある質問|常见问题|常見問題
공지사항|Notices|お知らせ|公告|公告
고객 후기|Reviews|お客様の声|顾客评价|顧客評價
가격표|Price list|料金表|价格表|價目表
가격|Price|料金|价格|價格
가격 안내|Prices|料金案内|价格说明|價格說明
합계|Total|合計|合计|合計
수량|Quantity|数量|数量|數量
날짜|Date|日付|日期|日期
시간|Time|時間|时间|時間
희망 날짜|Preferred date|ご希望の日付|希望日期|希望日期
희망 시간|Preferred time|ご希望の時間|希望时间|希望時間
질문|Question|質問|问题|問題
답변|Answer|回答|回答|回答
사진|Photo|写真|照片|照片
이전|Previous|前へ|上一个|上一個
다음|Next|次へ|下一个|下一個
이전 배너|Previous banner|前のバナー|上一张横幅|上一張橫幅
다음 배너|Next banner|次のバナー|下一张横幅|下一張橫幅
이전 사진|Previous photo|前の写真|上一张照片|上一張照片
다음 사진|Next photo|次の写真|下一张照片|下一張照片
이전 상품|Previous item|前の商品|上一件商品|上一件商品
다음 상품|Next item|次の商品|下一件商品|下一件商品
자동 넘김 멈추기|Pause slideshow|自動再生を停止|暂停轮播|暫停輪播
자동 넘김 시작|Start slideshow|自動再生を開始|开始轮播|開始輪播
상담 후 안내|Price on request|お問い合わせください|价格请咨询|價格請洽詢
상담 후 결정|Price on request|お問い合わせください|价格请咨询|價格請洽詢
가격 문의|Ask for price|料金はお問い合わせください|价格请咨询|價格請洽詢
무료|Free|無料|免费|免費
업체명|Business name|店名|店名|店名
업체|the business|店舗|商家|店家
상호 {0}|{0}|商号 {0}|商号 {0}|商號 {0}
상호|Business name|商号|商号|商號
대표|Owner|代表者|负责人|負責人
대표자|Owner|代表者|负责人|負責人
대표자명|Owner|代表者名|负责人姓名|負責人姓名
대표 {0}|Owner {0}|代表者 {0}|负责人 {0}|負責人 {0}
사업자등록번호|Business registration no.|事業者登録番号|营业执照号（韩国）|營業登記號碼（韓國）
사업자등록번호 {0}|Business registration no. {0}|事業者登録番号 {0}|营业执照号（韩国） {0}|營業登記號碼（韓國） {0}
통신판매업신고|Online sales registration|通信販売業届出番号|网络销售申报号（韩国）|網路銷售申報號（韓國）
통신판매업신고 {0}|Online sales registration no. {0}|通信販売業届出番号 {0}|网络销售申报号（韩国） {0}|網路銷售申報號（韓國） {0}
일부 사진은 예시 이미지입니다|Some photos are sample images|一部の写真はイメージです|部分图片为示例图|部分照片為示意圖
AI로 생성한 매장 예시 이미지입니다. 실제 매장 모습이 아닙니다.|This is an AI-generated sample image, not the actual store.|AIで生成したイメージ画像です。実際の店舗とは異なります。|此为AI生成的示例图，并非实际店铺。|此為AI生成的示意圖，並非實際店面。
사진 출처 {0}장|Photo credits ({0})|写真の出典 {0}点|图片来源 {0}张|照片來源 {0}張
무료 공개 중인 홈페이지입니다|This website is on a free trial|無料公開中のホームページです|本网站正在免费试用中|本網站正在免費試用中
구조픽 무료 공개 중 · 남은 시간|GUJOPICK free trial · time left|GUJOPICK 無料公開中・残り時間|GUJOPICK 免费试用中 · 剩余时间|GUJOPICK 免費試用中 · 剩餘時間
구조픽|GUJOPICK|GUJOPICK|GUJOPICK|GUJOPICK
이용약관|Terms of use|利用規約|使用条款|使用條款
개인정보처리방침|Privacy policy|プライバシーポリシー|隐私政策|隱私權政策
배송·교환·환불|Shipping, exchanges & refunds|配送・交換・返金|配送·换货·退款|配送·換貨·退款
예약 취소·환불|Cancellation & refunds|予約のキャンセル・返金|取消预约·退款|取消預約·退款
이용권 환불|Pass refunds|利用券の返金|会员卡退款|票券退款
예약금 환불|Deposit refunds|予約金の返金|定金退款|訂金退款
수강료 환불|Course refunds|受講料の返金|课程退款|課程退款
구조픽은 통신판매중개자이며 거래 당사자가 아닙니다. 상품과 배송, 교환과 환불은 판매자가 책임집니다.|GUJOPICK is an online marketplace intermediary and not a party to the transaction. The seller is responsible for products, shipping, exchanges and refunds.|GUJOPICKは通信販売の仲介者であり、取引の当事者ではありません。商品、配送、交換、返金の責任は販売者が負います。|GUJOPICK为网络销售中介，并非交易当事人。商品、配送、换货及退款均由卖家负责。|GUJOPICK為網路銷售中介，並非交易當事人。商品、配送、換貨及退款均由賣家負責。
개인정보 전달에 동의해 주세요.|Please agree to share your details.|個人情報の提供に同意してください。|请同意提供个人信息。|請同意提供個人資料。
필수 항목을 입력해 주세요.|Please fill in the required fields.|必須項目を入力してください。|请填写必填项。|請填寫必填欄位。
사진을 읽지 못했습니다. JPG나 PNG로 다시 골라 주세요.|We couldn’t read the photo. Please choose a JPG or PNG.|写真を読み込めませんでした。JPGまたはPNGを選んでください。|无法读取照片，请重新选择JPG或PNG。|無法讀取照片，請重新選擇JPG或PNG。
접수하지 못했습니다. 전화로 문의해 주세요.|We couldn’t send it. Please call us instead.|送信できませんでした。お電話でお問い合わせください。|发送失败，请电话咨询。|傳送失敗，請來電諮詢。
연결이 끊겼습니다. 다시 시도하거나 전화로 문의해 주세요.|Connection lost. Please try again or call us.|接続が切れました。もう一度お試しいただくか、お電話ください。|连接已断开，请重试或电话咨询。|連線中斷，請再試一次或來電諮詢。
{0} (접수번호 {1})|{0} (Ref. {1})|{0}（受付番号 {1}）|{0}（受理编号 {1}）|{0}（受理編號 {1}）
접수했습니다|Message received|受け付けました|已收到|已收到
접수했습니다. 확인 후 연락드리겠습니다.|We got your message and will get back to you soon.|受け付けました。確認後ご連絡いたします。|已收到，确认后会与您联系。|已收到，確認後會與您聯絡。
문의를 받았어요. 확인한 뒤 연락드리겠습니다.|We got your message and will get back to you soon.|お問い合わせを受け付けました。確認後ご連絡いたします。|已收到您的咨询，确认后会与您联系。|已收到您的諮詢，確認後會與您聯絡。
남겨 주신 연락처로 연락드리겠습니다.|We’ll contact you at the number you left.|ご記入いただいた連絡先にご連絡いたします。|我们会通过您留下的联系方式与您联系。|我們會透過您留下的聯絡方式與您聯絡。
{0}에 바로 전달됩니다.|Goes straight to {0}.|{0}に直接届きます。|将直接发送给{0}。|將直接傳送給{0}。
상담을 위해 이름과 연락처를 {0}에 전달하는 데 동의합니다. 분쟁이 생기면 홈페이지 운영사 구조픽도 확인할 수 있습니다. 90일 뒤 지워집니다.|I agree to share my name and phone number with {0} so they can reply. GUJOPICK, which runs this website, may review it if there is a dispute. Deleted after 90 days.|ご相談のため、お名前と連絡先を{0}に提供することに同意します。トラブルが生じた場合は、サイト運営会社GUJOPICKも確認することがあります。90日後に削除されます。|我同意将姓名和联系方式提供给{0}以便回复。如发生纠纷，网站运营方GUJOPICK也可查看。90天后删除。|我同意將姓名和聯絡方式提供給{0}以便回覆。若發生糾紛，網站營運方GUJOPICK也可查看。90天後刪除。
문의 답변을 위해 성함, 연락처, 문의 내용을 {0}에 전달하는 데 동의합니다. 분쟁이 생기면 홈페이지 운영사 구조픽도 확인할 수 있습니다. 90일 뒤 삭제합니다.|I agree to share my name, phone number and message with {0} so they can reply. GUJOPICK, which runs this website, may review it if there is a dispute. Deleted after 90 days.|お問い合わせへの回答のため、お名前、連絡先、内容を{0}に提供することに同意します。トラブルが生じた場合は、サイト運営会社GUJOPICKも確認することがあります。90日後に削除します。|我同意将姓名、联系方式和咨询内容提供给{0}以便回复。如发生纠纷，网站运营方GUJOPICK也可查看。90天后删除。|我同意將姓名、聯絡方式和諮詢內容提供給{0}以便回覆。若發生糾紛，網站營運方GUJOPICK也可查看。90天後刪除。
이 양식은 문의 접수용입니다. 예약이나 금액은 업체가 연락드린 뒤 확정됩니다.|This form is for enquiries only. Bookings and prices are confirmed after we contact you.|このフォームはお問い合わせ用です。ご予約や金額は、こちらからご連絡した後に確定します。|此表单仅用于咨询。预约和金额将在商家联系您后确认。|此表單僅供諮詢。預約與金額將在店家聯絡您後確認。
성함과 연락처를 확인해 주세요.|Please check your name and phone number.|お名前と連絡先をご確認ください。|请确认姓名和联系电话。|請確認姓名和聯絡電話。
방금 접수한 문의입니다.|We already received this message.|このお問い合わせはすでに受け付けています。|该咨询刚刚已提交。|此諮詢剛才已送出。
문의가 많아 잠시 접수를 멈췄습니다. 전화로 문의해 주세요.|We’re receiving a lot of messages right now. Please call us.|お問い合わせが集中しているため、一時的に受付を停止しています。お電話ください。|咨询较多，暂停受理，请电话咨询。|諮詢較多，暫停受理，請來電諮詢。
최대 3장|Up to 3|最大3枚|最多3张|最多3張
여러 개 고를 수 있습니다|Select all that apply|複数選択できます|可多选|可複選
{0} 고르기|Choose {0}|{0}を選ぶ|选择{0}|選擇{0}
{0} 입력|Enter {0}|{0}を入力|输入{0}|輸入{0}
문자|Text|SMS|短信|簡訊
문자 보내기|Send a text|SMSを送る|发送短信|傳送簡訊
예약|Booking|ご予約|预约|預約
예약하기|Book now|予約する|立即预约|立即預約
{0} 예약하기|Book {0}|{0}を予約する|预约{0}|預約{0}
{0} 예약|{0} booking|{0}のご予約|预约{0}|預約{0}
{0} 자세히 보기|See {0}|{0}を詳しく見る|查看{0}|查看{0}
{0} 보기|See {0}|{0}を見る|查看{0}|查看{0}
{0} 안내|{0}|{0}のご案内|{0}指南|{0}指南
예약 문의|Booking enquiry|ご予約のお問い合わせ|预约咨询|預約諮詢
예약 · 문의|Book / Contact|ご予約・お問い合わせ|预约 · 咨询|預約 · 諮詢
상담|Chat|相談|咨询|諮詢
{0} 상담|{0} chat|{0} 相談窓口|{0} 咨询|{0} 諮詢
회원|Members|会員|会员|會員
로그인|Log in|ログイン|登录|登入
회원가입|Sign up|会員登録|注册|註冊
내 주문|My orders|注文履歴|我的订单|我的訂單
전체 상품|All products|すべての商品|全部商品|全部商品
장바구니|Cart|カート|购物车|購物車
장바구니 {0}개, {1}|Cart: {0} items, {1}|カート {0}点、{1}|购物车 {0}件，{1}|購物車 {0}件，{1}
담기|Add to cart|カートに入れる|加入购物车|加入購物車
{0} 담기|Add {0} to cart|{0}をカートに入れる|将{0}加入购物车|將{0}加入購物車
하나 빼기|Remove one|1つ減らす|减少一件|減少一件
하나 더|Add one|1つ増やす|增加一件|增加一件
주문하기|Order|注文する|下单|下單
주문|Order|注文|订单|訂單
주문서|Order form|注文書|订单信息|訂單資訊
주문 상품|Your items|ご注文商品|订购商品|訂購商品
상품 금액|Subtotal|商品金額|商品金额|商品金額
결제 금액|Total|お支払い金額|支付金额|付款金額
배송비|Shipping|送料|运费|運費
배송비 {0}|Shipping {0}|送料 {0}|运费 {0}|運費 {0}
무료 배송|Free shipping|送料無料|免运费|免運費
배송비 없이 보내 드려요|Free shipping|送料無料でお届けします|免运费寄送|免運費寄送
더 담으면 무료 배송|more for free shipping|の追加で送料無料|再买即可免运费|再買即可免運費
더 담으면 배송비가 없어요|more for free shipping|の追加で送料無料|再买即可免运费|再買即可免運費
무료 배송이 적용됐어요|Free shipping applied|送料無料になりました|已享免运费|已享免運費
{0} 더 담으면 무료 배송|Add {0} for free shipping|あと{0}で送料無料|再买{0}即可免运费|再買{0}即可免運費
{0} 더 담으면 배송비가 없어요|Add {0} for free shipping|あと{0}で送料無料|再买{0}即可免运费|再買{0}即可免運費
{0}부터 무료 배송|Free shipping from {0}|{0}以上で送料無料|满{0}免运费|滿{0}免運費
총 {0}|Total {0}|合計 {0}|共{0}|共{0}
부터 무료 배송|and up ships free|以上で送料無料|起免运费|起免運費
바로 구매|Buy now|今すぐ購入|立即购买|立即購買
받는 분|Recipient|お届け先のお名前|收件人|收件人
받는 주소|Delivery address|お届け先住所|收货地址|收件地址
결제|Payment|お支払い|支付|付款
결제하기|Pay|支払う|支付|付款
{0} 결제하기|Pay {0}|{0}を支払う|支付{0}|支付{0}
예약하고 결제하기|Book and pay|予約して支払う|预约并支付|預約並付款
신용카드|Credit card|クレジットカード|信用卡|信用卡
카카오페이|KakaoPay|KakaoPay|KakaoPay|KakaoPay
네이버페이|Naver Pay|NAVER Pay|NAVER Pay|NAVER Pay
금액이 정해지지 않은 이용권입니다. 문의해 주세요.|The price isn’t set yet. Please contact us.|料金が未定の利用券です。お問い合わせください。|该项目价格未定，请咨询我们。|此項目價格未定，請向我們諮詢。
실제 상품 주문|Order products|商品を注文|订购商品|訂購商品
실제 예약 일정|Available dates|予約可能日|可预约日期|可預約日期
체크아웃|Check-out|チェックアウト|退房|退房
체크인|Check-in|チェックイン|入住|入住
예약 날짜|Booking date|予約日|预约日期|預約日期
예약 시간|Booking time|予約時間|预约时间|預約時間
상품|Product|商品|商品|商品
보기|View|見る|查看|查看
재고 {0}|{0} in stock|在庫 {0}|库存 {0}|庫存 {0}
1박|1 night|1泊|1晚|1晚
2박|2 nights|2泊|2晚|2晚
1회|1x|1回|1次|1次
일|Sun|日|日|日
가|A|A|A|A
1번|No. 1|1番|1号|1號
1년|1 yr|1年|1年|1年
1주|1 wk|1週|1周|1週
1개월|1 mo|1か月|1个月|1個月
1층|1F|1階|1楼|1樓
{0} /박|{0} / night|{0}／泊|{0}/晚|{0}/晚
1인|1 person|1名|1人|1人
10% 할인|10% off|10%オフ|优惠10%|優惠10%
첫 방문|First visit|初めての方|首次到店|首次到店
1명|1 person|1名|1人|1人
2명|2 people|2名|2人|2人
{0}명|{0} people|{0}名|{0}人|{0}人
{0}개|{0}|{0}個|{0}个|{0}個
{0}분|{0} min|{0}分|{0}分钟|{0}分鐘
{0}시간|{0} hr|{0}時間|{0}小时|{0}小時
1시간 30분|1 hr 30 min|1時間30分|1小时30分钟|1小時30分鐘
약 {0}분|About {0} min|約{0}分|约{0}分钟|約{0}分鐘
오전 {0}시|{0} AM|午前{0}時|上午{0}点|上午{0}點
오후 {0}시|{0} PM|午後{0}時|下午{0}点|下午{0}點
{0}부터|From {0}|{0}から|{0}起|{0}起
{0}까지|Until {0}|{0}まで|截至{0}|至{0}
알림|Notice|お知らせ|通知|通知
사장님|the owner|オーナー|店主|老闆
상담창 열기|Open chat|チャットを開く|打开咨询窗口|開啟諮詢視窗
상담창 닫기|Close chat|チャットを閉じる|关闭咨询窗口|關閉諮詢視窗
글자 크게|Larger text|文字を大きく|放大文字|放大文字
자동으로 바로 답해드려요|Instant automatic replies|自動ですぐにお答えします|自动即时回复|自動即時回覆
궁금한 거 편하게 물어보세요|Ask us anything|お気軽にご質問ください|有问题请随时提问|有問題歡迎隨時詢問
안녕하세요! {0}이에요. 궁금한 거 눌러보시거나 편하게 물어보세요.|Hi! This is {0}. Tap a question below or just ask.|こんにちは！{0}です。気になる項目を押すか、お気軽にご質問ください。|您好！这里是{0}。请点击想了解的内容，或直接提问。|您好！這裡是{0}。請點選想了解的內容，或直接提問。
안녕하세요! {0}예요. 궁금한 거 눌러보시거나 편하게 물어보세요.|Hi! This is {0}. Tap a question below or just ask.|こんにちは！{0}です。気になる項目を押すか、お気軽にご質問ください。|您好！这里是{0}。请点击想了解的内容，或直接提问。|您好！這裡是{0}。請點選想了解的內容，或直接提問。
안녕하세요! 궁금한 거 눌러보시거나 편하게 물어보세요.|Hi! Tap a question below or just ask.|こんにちは！気になる項目を押すか、お気軽にご質問ください。|您好！请点击想了解的内容，或直接提问。|您好！請點選想了解的內容，或直接提問。
안녕하세요! 뭐가 궁금하세요?|Hi! What would you like to know?|こんにちは！何が気になりますか？|您好！想了解什么呢？|您好！想了解什麼呢？
안녕하세요, 반가워요! 편하게 물어보세요.|Hello, nice to meet you! Ask us anything.|こんにちは！お気軽にご質問ください。|您好，很高兴见到您！请随时提问。|您好，很高興見到您！歡迎隨時詢問。
가격 알려주세요|How much is it?|料金を教えてください|请告诉我价格|請告訴我價格
사장님께 물어보기|Ask the owner|オーナーに聞く|咨询店主|詢問老闆
{0}께 물어보기|Ask {0}|{0}に聞く|咨询{0}|詢問{0}
{0}에게 물어보기|Ask {0}|{0}に聞く|咨询{0}|詢問{0}
{0}이 답하고 있어요|{0} is replying|{0}が対応しています|{0}正在回复|{0}正在回覆
{0}가 답하고 있어요|{0} is replying|{0}が対応しています|{0}正在回复|{0}正在回覆
{0} 부르는 중 {1}|Calling {0} {1}|{0}を呼び出し中 {1}|正在联系{0} {1}|正在聯絡{0} {1}
끝난 상담이에요|This chat has ended|終了したチャットです|咨询已结束|諮詢已結束
{0}께 알렸어요! 답이 오면 여기에 바로 떠요. 기다리는 동안 궁금한 거나 사진 남겨주세요.|We’ve let {0} know! The reply will appear right here. Feel free to leave questions or photos while you wait.|{0}にお知らせしました！返信はここに表示されます。お待ちの間、ご質問や写真をお送りください。|已通知{0}！回复会直接显示在这里。等待期间可以留下问题或照片。|已通知{0}！回覆會直接顯示在這裡。等待期間可以留下問題或照片。
{0}이 잠깐 자리를 비웠나 봐요. 연락처 남겨주시면 보고 연락드릴게요!|{0} seems to be away for a moment. Leave your number and we’ll get back to you!|{0}は少し席を外しているようです。連絡先を残していただければご連絡いたします！|{0}似乎暂时不在。请留下联系方式，我们会尽快联系您！|{0}似乎暫時不在。請留下聯絡方式，我們會盡快聯絡您！
사진 보내기|Send photos|写真を送る|发送照片|傳送照片
사진 크게 보기|Enlarge photo|写真を拡大|查看大图|查看大圖
사진 닫기|Close photo|写真を閉じる|关闭照片|關閉照片
보낸 사진|Sent photo|送った写真|已发送的照片|已傳送的照片
사진을 못 불러왔어요|Couldn’t load the photo|写真を読み込めませんでした|照片加载失败|照片載入失敗
이 사진은 못 읽었어요. 다른 사진으로 보내주세요.|We couldn’t read this photo. Please try another one.|この写真は読み込めませんでした。別の写真をお送りください。|无法读取这张照片，请换一张发送。|無法讀取這張照片，請換一張傳送。
지금은 보내지 못했어요. 잠시 뒤 다시 보내주세요.|Couldn’t send it right now. Please try again shortly.|送信できませんでした。しばらくしてからもう一度お送りください。|暂时无法发送，请稍后再试。|暫時無法傳送，請稍後再試。
연결이 늦어서 못 보냈어요. 다시 보내주세요.|The connection was slow. Please send it again.|接続が遅く送信できませんでした。もう一度お送りください。|网络较慢，发送失败，请重新发送。|連線較慢，傳送失敗，請重新傳送。
인터넷 연결을 확인하고 다시 보내주세요.|Check your internet connection and try again.|インターネット接続を確認して、もう一度お送りください。|请检查网络后重新发送。|請檢查網路後重新傳送。
남기기|Send|送信|提交|送出
답을 드리려고 이름, 연락처, 문의 내용을 {0}에 전달하는 데 동의해요. 분쟁이 생기면 운영사 구조픽도 확인할 수 있고, 90일 뒤에 지워요.|I agree to share my name, phone number and message with {0} so they can reply. GUJOPICK may review it if there is a dispute. Deleted after 90 days.|回答のため、お名前、連絡先、内容を{0}に提供することに同意します。トラブルが生じた場合は運営会社GUJOPICKも確認することがあり、90日後に削除します。|我同意将姓名、联系方式和内容提供给{0}以便回复。如发生纠纷，运营方GUJOPICK也可查看，90天后删除。|我同意將姓名、聯絡方式和內容提供給{0}以便回覆。若發生糾紛，營運方GUJOPICK也可查看，90天後刪除。
하고 싶은 말 (안 적어도 돼요)|Message (optional)|メッセージ（任意）|留言（选填）|留言（選填）
예: 저녁 6시 이후에 전화 주세요|e.g. Please call after 6 PM|例：18時以降にお電話ください|例：请在晚上6点后来电|例：請於晚上6點後來電
연락처를 다시 확인해 주세요.|Please check your phone number.|電話番号をもう一度ご確認ください。|请再次确认联系电话。|請再次確認聯絡電話。
접수하지 못했어요. 전화로 문의해 주세요.|We couldn’t send it. Please call us.|送信できませんでした。お電話ください。|提交失败，请电话咨询。|送出失敗，請來電諮詢。
문의 잘 남겼어요! 확인하고 연락드릴게요.|Got it! We’ll check and get back to you.|承りました！確認してご連絡いたします。|已收到！确认后会联系您。|已收到！確認後會聯絡您。
접수번호: {0}|Ref. {0}|受付番号：{0}|受理编号：{0}|受理編號：{0}
대화 내용, 들어온 경로, 기기 종류는 답하는 데만 쓰고 30일 뒤에 지워요.|Your chat, how you got here and your device type are used only to reply, and deleted after 30 days.|会話内容、流入経路、端末の種類は回答のためだけに使用し、30日後に削除します。|对话内容、访问来源和设备类型仅用于回复，30天后删除。|對話內容、來訪途徑和裝置類型僅用於回覆，30天後刪除。
지난 대화 불러오는 중이에요|Loading your previous chat|前回の会話を読み込んでいます|正在加载之前的对话|正在載入先前的對話
끝내기|End chat|終了|结束|結束
영업시간 알려드릴게요! {0}|Here are our hours! {0}|営業時間はこちらです！{0}|营业时间如下！{0}|營業時間如下！{0}
이 시간에 열려 있어요. {0}|We’re open at these times. {0}|こちらの時間に営業しています。{0}|我们在以下时间营业。{0}|我們在以下時間營業。{0}
여기로 오시면 돼요! {0}|Here’s where to find us! {0}|こちらへお越しください！{0}|请到这里来！{0}|請到這裡來！{0}
저희 주소예요. {0}|This is our address. {0}|こちらが住所です。{0}|这是我们的地址。{0}|這是我們的地址。{0}
여기로 전화 주시면 돼요! {0}|You can call us here! {0}|こちらへお電話ください！{0}|请拨打这个电话！{0}|請撥打這支電話！{0}
영업시간 알려드릴게요!|Here are our hours!|営業時間はこちらです！|营业时间如下！|營業時間如下！
이 시간에 열려 있어요.|We’re open at these times.|こちらの時間に営業しています。|我们在以下时间营业。|我們在以下時間營業。
가끔 갑자기 쉬는 날도 있으니 멀리서 오시면 미리 확인해 주세요.|We sometimes close unexpectedly, so please check before a long trip.|臨時休業の場合もありますので、遠方からお越しの際は事前にご確認ください。|偶尔会临时休息，远道而来请提前确认。|偶爾會臨時公休，遠道而來請事先確認。
쉬는 날: {0}|{0}|定休日：{0}|休息日：{0}|公休日：{0}
여는 시간은 전화로 한번 확인해 주세요.|Please call us to check opening hours.|営業時間はお電話でご確認ください。|营业时间请来电确认。|營業時間請來電確認。
가격 알려드릴게요!|Here are our prices!|料金はこちらです！|价格如下！|價格如下！
지금 가격은 이래요.|These are our current prices.|現在の料金です。|目前的价格如下。|目前的價格如下。
지금 적혀 있는 가격은 이래요.|These are the prices we have listed.|現在掲載している料金です。|目前标示的价格如下。|目前標示的價格如下。
그건 가격이 아직 안 적혀 있어요.|That price isn’t listed yet.|そちらの料金はまだ掲載していません。|该项目价格尚未标示。|此項目價格尚未標示。
이 밖에도 {0}가지 더 있어요.|And {0} more.|ほかにも{0}種類あります。|另外还有{0}种。|另外還有{0}種。
{0}: 가격은 문의해 주세요|{0}: please ask for the price|{0}：料金はお問い合わせください|{0}：价格请咨询|{0}：價格請洽詢
여기로 오시면 돼요!|Here’s where to find us!|こちらへお越しください！|请到这里来！|請到這裡來！
저희 주소예요.|This is our address.|こちらが住所です。|这是我们的地址。|這是我們的地址。
여기로 전화 주시면 돼요!|You can call us here!|こちらへお電話ください！|请拨打这个电话！|請撥打這支電話！
영업시간은 아직 안 적혀 있어요. 남겨주시면 확인해서 알려드릴게요!|Our hours aren’t listed yet. Leave a message and we’ll let you know!|営業時間はまだ掲載していません。残していただければ確認してお知らせします！|营业时间尚未标示。请留言，我们确认后告诉您！|營業時間尚未標示。請留言，我們確認後告訴您！
주소는 아직 안 적혀 있어요. 남겨주시면 확인해서 알려드릴게요!|Our address isn’t listed yet. Leave a message and we’ll let you know!|住所はまだ掲載していません。残していただければ確認してお知らせします！|地址尚未标示。请留言，我们确认后告诉您！|地址尚未標示。請留言，我們確認後告訴您！
가격은 아직 안 적혀 있어요. 남겨주시면 확인해서 알려드릴게요!|Prices aren’t listed yet. Leave a message and we’ll let you know!|料金はまだ掲載していません。残していただければ確認してお知らせします！|价格尚未标示。请留言，我们确认后告诉您！|價格尚未標示。請留言，我們確認後告訴您！
영업시간은 제가 아직 몰라요. 직접 물어보시는 게 정확해요.|I don’t have our hours yet. It’s best to ask us directly.|営業時間はまだわかりません。直接お問い合わせいただくのが確実です。|我还不清楚营业时间，建议直接询问我们。|我還不清楚營業時間，建議直接詢問我們。
주소는 제가 아직 몰라요. 직접 물어보시는 게 정확해요.|I don’t have our address yet. It’s best to ask us directly.|住所はまだわかりません。直接お問い合わせいただくのが確実です。|我还不清楚地址，建议直接询问我们。|我還不清楚地址，建議直接詢問我們。
가격은 제가 아직 몰라요. 직접 물어보시는 게 정확해요.|I don’t have prices yet. It’s best to ask us directly.|料金はまだわかりません。直接お問い合わせいただくのが確実です。|我还不清楚价格，建议直接询问我们。|我還不清楚價格，建議直接詢問我們。
네이버 지도에서 위치 보실 수 있어요.|You can find us on Naver Map.|NAVERマップで場所をご覧いただけます。|您可以在NAVER地图上查看位置。|您可以在NAVER地圖上查看位置。
예약은 아래에서 바로 하실 수 있어요!|You can book right below!|下のボタンからすぐにご予約いただけます！|您可以在下方直接预约！|您可以在下方直接預約！
언제가 좋으세요? 날짜랑 시간 남겨주시면 확인하고 연락드릴게요.|When works for you? Leave a date and time and we’ll confirm with you.|いつがよろしいですか？日時を残していただければ、確認してご連絡いたします。|您希望什么时候来？请留下日期和时间，我们确认后联系您。|您希望什麼時候來？請留下日期和時間，我們確認後聯絡您。
예약 도와드릴게요! 원하는 날짜랑 시간을 남겨주세요.|Happy to help you book! Leave your preferred date and time.|ご予約をお手伝いします！ご希望の日時を残してください。|我们来帮您预约！请留下希望的日期和时间。|我們來協助您預約！請留下希望的日期和時間。
문의 남겨주시면 저희가 연락드릴게요.|Leave a message and we’ll contact you.|お問い合わせを残していただければ、ご連絡いたします。|请留言，我们会与您联系。|請留言，我們會與您聯絡。
카카오톡으로 묻기|Ask on KakaoTalk|カカオトークで聞く|通过KakaoTalk咨询|透過KakaoTalk諮詢
도움이 됐다니 다행이에요! 또 궁금한 거 있으면 물어보세요.|Glad it helped! Ask again any time.|お役に立ててよかったです！またいつでもご質問ください。|很高兴能帮到您！有其他问题请随时提问。|很高興能幫到您！有其他問題歡迎隨時詢問。
별말씀을요! 언제든 또 물어보세요.|You’re welcome! Ask again any time.|どういたしまして！いつでもご質問ください。|不客气！欢迎随时提问。|不客氣！歡迎隨時詢問。
저는 자동으로 답하고 있어요. 직접 얘기하고 싶으시면 전화 주시거나 문의 남겨주세요!|I’m an automatic assistant. To talk to a person, please call us or leave a message!|私は自動応答です。直接お話しになりたい場合は、お電話いただくかお問い合わせを残してください！|我是自动回复。如需人工服务，请来电或留言！|我是自動回覆。如需專人服務，請來電或留言！
음, 이건 제가 정확히 모르겠어요. 남겨주시면 확인하고 알려드릴게요!|I’m not sure about that one. Leave a message and we’ll find out for you!|申し訳ありませんが、正確なことがわかりません。残していただければ確認してお知らせします！|这个问题我不太确定。请留言，我们确认后告诉您！|這個問題我不太確定。請留言，我們確認後告訴您！
이건 직접 확인해 드리는 게 좋겠어요. 전화 주시거나 문의 남겨주세요.|It’s best if we check this for you. Please call us or leave a message.|こちらは直接確認させていただきます。お電話いただくか、お問い合わせを残してください。|这个问题需要我们直接确认。请来电或留言。|這個問題需要我們直接確認。請來電或留言。
가격은 문의 주시면 알려드릴게요.|Contact us for the price.|料金はお問い合わせください。|价格请向我们咨询。|價格請向我們諮詢。
상황에 따라 조금 달라질 수 있어요.|Prices may vary slightly.|状況により多少変わることがあります。|价格可能会因情况略有变动。|價格可能會因情況略有變動。
{0}원|₩{0}|{0}ウォン|₩{0}|₩{0}
이 글은 자동으로 번역했어요|Automatically translated from Korean|韓国語から自動翻訳しています|由韩语自动翻译|由韓語自動翻譯
`
const COL={en:1,ja:2,zh:3,tw:4},made={}
export const base=l=>made[l]??=Object.fromEntries(ROWS.split('\n').filter(x=>x.includes('|')).map(x=>{const c=x.split('|');if(c.length!==5)throw Error('번역 줄을 확인하세요: '+c[0]);return [c[0],c[COL[l]]]}))
