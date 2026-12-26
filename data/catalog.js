/* ==========================================================
   Quantastro Studio 作品清單：想新增作品，只要改這個檔案
   詳細說明請看 README.md。新的加在最上面，每一筆結尾加逗號。

   type 可用：
     ride    騎乘影片（腳踏車、單輪車、騎乘故事）
     anim    動畫短片（3D 動畫、卡通、科學小故事）
     sim     互動仿真（網頁上就能玩的 3D 或物理模擬）
     making  幕後製作（Blender 場景、預覽圖、製作過程）

   影片：youtube 填 YouTube 網址 watch?v= 後面的 11 個字元
   互動仿真：url 填網址（例如 sims/bike-balance.html 或 https://quantastro.org/games/...）
   還沒完成的作品：加上 soon:true，會顯示「製作中」，不能點
   可選：series 系列名稱、featured:true 放到最上方大卡片、image 封面圖、isNew:true 顯示 NEW、tall:true 直式影片

   範例：
   // { type:'ride', title:'作品名稱', desc:'一句話介紹', youtube:'dQw4w9WgXcQ', series:'騎乘安全', date:'2026-12-31' },
   ========================================================== */
window.STUDIO_ITEMS = [
  { type:'anim', title:'新年快樂 2027 跨年演唱會 MV', desc:'三、二、一，新年快樂！四位 AI 虛擬歌手男女合唱的原創跨年歌曲，1 分鐘，附繁中歌詞。', youtube:'C342zBBeT-I', series:'AI 音樂 MV', isNew:true, date:'2026-12-26' },
  { type:'anim', title:'《新年快樂演唱會》2027 跨年齊唱齊舞', desc:'四位歌手站上跨年舞台，在煙火裡齊唱齊舞：新年快樂，明年見！附繁中歌詞。（人物與畫面為 AI 生成）', youtube:'wb4V-t_4XnY', series:'AI 音樂 MV', isNew:true, date:'2026-12-26' },
  { type:'making', title:'3 天用 Muse 生成 85 支 AI 影片', desc:'三天、85 支、共 835 秒，最後額度又滿了。26 秒看完這份使用紀錄。', youtube:'W3Rxo7jtIxY', tall:true, image:'images/muse-usage-85.jpg', series:'AI 協作', isNew:true, date:'2026-12-26' },
  { type:'anim', title:'宿舍舞步大亂鬥', desc:'閃身步、狗熊哆嗦毛、軟趴趴爪手，三種舞步 30 秒全整合。（人物與畫面為 AI 生成）', youtube:'6Eg0BSL40So', series:'宿舍舞步', isNew:true, date:'2026-12-25' },
  { type:'anim', title:'宿舍手勢舞：10 秒跟著比', desc:'在宿舍裡跳一段 10 秒手勢舞。跟著一起比，看看你學會了嗎？（人物與畫面為 AI 生成）', youtube:'0DMfMvMJSDM', series:'宿舍舞步', isNew:true, date:'2026-12-25' },
  { type:'making', title:'Muse 圖生好了，Claude 卻拿不到？', desc:'用 Google Drive 當共用資料夾，讓兩個 AI 分工：Claude 出題、Muse 生圖，不用再一張一張轉貼。74 秒看完五個步驟。', youtube:'nEv1hxUa7e4', tall:true, image:'images/muse-claude-workflow.jpg', series:'AI 協作', isNew:true, date:'2026-12-25' },
  { type:'making', title:'同一個遊戲主角，我做了三次', desc:'《星核遠征隊》主角改造過程：原本、Blender 重做、再換上 AI 產生的擬真動作，40 秒看完差別。', youtube:'GjhnjxlEfFg', tall:true, image:'images/star-core-reel.jpg', series:'遊戲製作', isNew:true, date:'2026-12-25' },
  { type:'sim', title:'天門山甩尾賽', desc:'開著皮卡從山腳甩尾衝上天門洞！照真實地圖做的 11.1 公里通天大道，可以跑全程或挑六個路段練習，和自己的幽靈車比快。建議用電腦鍵盤玩。', url:'sims/tianmen-race/', image:'images/tianmen-race.jpg', series:'賽車', featured:true, isNew:true, date:'2026-12-24' },
  { type:'sim', title:'天門山飄移模擬', desc:'看黑色皮卡一路甩尾攻上天門洞！照公開地圖重建的通天大道，15 段飄移，可以自己切換視角和畫質。', url:'sims/tianmen-drift/', image:'images/tianmen-drift.jpg', series:'賽車', featured:true, isNew:true, date:'2026-12-24' },
  { type:'sim', title:'Speedster 腳踏車下坡', desc:'從 1,309 公尺一路衝到山下！照真實地圖做的奧地利 Leogang 下坡賽道，三位選手、三台車自由搭配，和自己的最佳紀錄比快。', url:'sims/speedster-downhill/', image:'images/speedster-downhill.jpg', series:'腳踏車', featured:true, isNew:true, date:'2026-12-24' },
  { type:'sim', title:'佛羅里達飄移模擬', desc:'開著拉力車甩尾、衝過水池，最後跳上車頂。15 段飄移特技，可以自己切換視角和畫質。', url:'sims/florida-drift/', image:'images/florida-drift.jpg', series:'賽車', featured:true, isNew:true, date:'2026-12-23' },
  { type:'anim', title:'《星月令》國風 AI 女團 MV', desc:'「我把夜空折成信，寄給夢裡的人。」四人國風女團的 AI 原創音樂 MV，附繁中歌詞。', youtube:'vnUnBICwZ8o', series:'AI 音樂 MV', featured:true, isNew:true, date:'2026-12-22' },
  { type:'anim', title:'Inside These Walls 這些牆裡唯一的歌', desc:'用 AI 製作的原創音樂 MV。', youtube:'Wl6Rc68VAtM', series:'AI 音樂 MV', isNew:true, date:'2026-12-06' },
  { type:'anim', title:'Inside These Walls 這些牆裡唯一的歌（1 分鐘版）', desc:'同一首 AI 原創音樂 MV 的 1 分鐘精華版。', youtube:'AGVbPgLbINM', series:'AI 音樂 MV', isNew:true, date:'2026-12-06' },
  { type:'ride', title:'七十二歲的第一次', desc:'七十二歲那年，第一次騎上腳踏車的故事。完整版短片，6 分 16 秒。', youtube:'kjX64R1BCMw', series:'騎乘故事', date:'2026-11-23' },
  { type:'ride', title:'夜騎安全 5 件事（3D 版）', desc:'晚上騎車要注意的 5 件事，用 Blender 3D 動畫走一趟夜路。', series:'騎乘安全', soon:true, date:'2026-12-05' },
  { type:'ride', title:'南庄老街美食團（3D 版）', desc:'騎車逛南庄老街、一路找美食的 3D 騎乘動畫。', series:'騎乘路線', soon:true, date:'2026-12-05' },
  { type:'ride', title:'北斗國中獨輪車錦標賽', desc:'一個輪子也能比賽：北斗國中的獨輪車錦標賽。', series:'單輪車', soon:true, date:'2026-12-05' },
];
