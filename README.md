# Quantastro Studio 新增作品指南

網站：<https://studio.quantastro.org>（主站是 <https://quantastro.org>）

騎乘影片、3D 動畫、互動仿真與幕後製作。影片都放在 **YouTube**，網站只負責嵌入播放，不放影片檔。

## 網站的結構

| 位置 | 放什麼 |
|---|---|
| `index.html` | 首頁（平常不用改） |
| `data/catalog.js` | **作品清單：新增作品只要改這裡** |
| `sims/` | 互動仿真的 HTML（之後新增） |
| `images/` | 封面圖片（沒有封面時，影片會自動用 YouTube 縮圖） |

## 新增一部影片

1. 先把影片上傳到 YouTube（可以設成「不公開」，有連結的人就能看，網站也能嵌入）。
2. 複製網址 `watch?v=` 後面的 11 個字元，例如 `https://www.youtube.com/watch?v=pqIntbQ0-O4` 的 `pqIntbQ0-O4`。
3. 打開 `data/catalog.js`，在 `window.STUDIO_ITEMS = [` 下一行加上：

```js
{ type:'ride', title:'作品名稱', desc:'一句話介紹', youtube:'影片ID', series:'騎乘安全', date:'2026-12-31' },
```

`type` 可用：`ride` 騎乘影片、`anim` 動畫短片、`sim` 互動仿真、`making` 幕後製作。

可選欄位：`series` 系列名稱（同類型有兩個以上系列時會出現篩選按鈕）、`featured:true` 放到最上方大卡片、`image` 封面圖、`isNew:true` 顯示 NEW、`soon:true` 顯示「製作中」（還不能播放）。

已經列為「製作中」的作品，上傳後只要加上 `youtube:'影片ID'`，並把 `soon:true` 刪掉。

## 最簡單的方式：直接告訴 Claude

例如：「把這部 YouTube 影片放上 studio：（網址），騎乘影片，系列騎乘安全」。

## 注意

- 影片裡有學生或可辨識的人，公開前要取得同意（未成年要取得家長同意）。
- 配樂和素材要能合法公開使用。
- 這個 repo 是公開的，不要放密碼、學生資料或原始影片檔。
