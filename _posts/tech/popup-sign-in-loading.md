---
title: '登入視窗都關了，為什麼按鈕還在轉？'
desc: '用互動範例重現登入彈窗關閉後的卡住狀態，拆解瀏覽器焦點、延遲回應與過期的登入嘗試。'
type: 'tech'
coverImage: '/assets/posts/tech/popup-sign-in-loading-cover.webp'
date: '2026-12-10T09:30:00.000Z'
labels: ['javascript', 'react', 'authentication']
---

想像你在訂位網站登入，畫面上有「使用 Google 登入」和「使用手機號碼登入」兩個選項。你按下 Google 按鈕後，瀏覽器開了一個小視窗讓你選帳號，原本的訂位頁還留在後面。為了避免你在等候期間又送出一次登入，網站暫時停用兩個按鈕，並在 Google 按鈕上顯示轉圈。

假如你還沒選帳號就關掉小視窗，回到訂位頁想改用手機號碼，卻發現按鈕還是灰的。從你的角度，Google 視窗已經關了，理應可以繼續。從網站的角度，它還在等 Firebase 的登入 SDK（網站用來開啟視窗、接收登入結果的程式庫）回報這次嘗試已經結束。**視窗消失和網站收到結果，中間可能隔了一段時間。**

還有另一種情況。你已經選好 Google 帳號，頁面先回到眼前，成功結果晚一點才到。如果網站一看到你回來就把這次登入作廢，你明明完成了操作，卻得再登入一次。這就是為什麼要分開處理「按鈕何時可以再按」和「這次登入結果還要不要接受」。

## 用一個實際順序看差別

假設你按 Google 登入後，在第 2 秒回到訂位頁。Google 的結果還在路上，你在第 4 秒改用手機登入並完成驗證。到了第 5 秒，原本的 Google 登入才回報成功。這時畫面應該保留你最後選的手機登入。如果你在第 4 秒沒有切換，第 5 秒抵達的 Google 結果就仍然有效。

開始登入並回到頁面。等一秒後，按右欄的「改用其他方式」，再按「SDK 回報成功」，比較兩欄的結果。

<!-- interactive-demo -->

## 再試兩種情況

1. **關掉彈窗，SDK 晚一點才確認。** 按「重來」，再開始登入並回到頁面。右欄先恢復操作，左欄要等你按「SDK 回報關閉」才解鎖。
2. **回到頁面後，原本的登入才成功。** 重來一次，回到頁面後直接按「SDK 回報成功」。只要你還沒改用其他方式，右欄仍會顯示彈窗登入成功。

## 為什麼 `finally` 解鎖還是太慢

最直覺的寫法是按下按鈕時設定 `loading`，在 `finally` 解鎖。Firebase 的 `signInWithPopup` 會透過 Promise 回傳登入結果或錯誤，使用者關閉彈窗可以收到 `auth/popup-closed-by-user`。但 `finally` 只能在 Promise 結束後執行，這段等待時間裡，使用者已經回到頁面，卻還不能做下一步。[Firebase 彈窗登入 API](https://firebase.google.com/docs/reference/js/auth#signinwithpopup) · [Firebase 彈窗錯誤說明](https://firebase.google.com/docs/reference/js/v8/firebase.auth.Auth#signinwithpopup)

瀏覽器提供的是另一類訊號。`window` 的 `focus` 告訴我們視窗拿回焦點，`document` 的 `visibilitychange` 可以告訴我們分頁重新可見。切換分頁、切到其他視窗再切回來，也可能發出這些訊號。它們適合用來考慮恢復操作，登入是否完成仍要看 SDK 的結果。[MDN 的 focus 文件](https://developer.mozilla.org/en-US/docs/Web/API/Window/focus_event) · [MDN 的 Page Visibility API 文件](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)

## 把操作鎖和登入嘗試分開

用 `controlsLocked` 表示按鈕現在是否停用。每次開始登入時，另外建立一個 `attemptId`，用來判斷稍後回來的結果還屬不屬於目前這次嘗試。回到頁面時，只釋放操作鎖，讓原本的 `attemptId` 繼續有效。開始另一種登入方式時，才換成新的 `attemptId`。

| 發生什麼事 | 按鈕 | 目前的登入嘗試 |
| --- | --- | --- |
| 開始彈窗登入 A | 暫時鎖住 | A |
| 頁面恢復焦點，短暫等待後仍未收到結果 | 恢復可操作 | A 繼續等 |
| 使用者改用另一種方式 B | 由 B 的流程控制 | B 取代 A |
| A 的結果在 B 開始後抵達 | 不變 | 只接受 B 的結果 |

下方兩段共用同一組函式。`openPopup` 向 SDK 要登入結果，`setControlsLocked` 控制按鈕能不能按，`showSignedIn` 和 `showError` 更新畫面。

### 修改前：等 SDK 回應才解鎖

```javascript
async function signIn(openPopup) {
  setControlsLocked(true);

  try {
    const result = await openPopup();
    showSignedIn(result);
  } catch (error) {
    if (error?.code !== 'auth/popup-closed-by-user') showError(error);
  } finally {
    // SDK 還沒回應時，即使使用者已經回到頁面，也到不了這一行。
    setControlsLocked(false);
  }
}
```

### 修改後：先解鎖，再判斷結果要不要採用

```javascript
let activeAttempt = 0;
let releaseTimer;

async function signIn(openPopup) {
  // 每次開始新的登入，上一筆嘗試就失去更新畫面的資格。
  const attemptId = ++activeAttempt;
  clearTimeout(releaseTimer);
  setControlsLocked(true);

  try {
    const result = await openPopup();
    // 已改用其他登入方式時，略過晚到的舊結果。
    if (attemptId === activeAttempt) showSignedIn(result);
  } catch (error) {
    if (attemptId === activeAttempt && error?.code !== 'auth/popup-closed-by-user') {
      showError(error);
    }
  } finally {
    // 舊登入結束時，也不能解鎖新登入正在使用的按鈕。
    if (attemptId === activeAttempt) {
      clearTimeout(releaseTimer);
      setControlsLocked(false);
    }
  }
}

// 頁面重新取得焦點時，用待定登入的 attemptId 呼叫這個函式。
function releaseControlsOnReturn(attemptId) {
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => {
    // 只解鎖按鈕。保留 attemptId，讓原登入的成功結果仍可被接受。
    if (attemptId === activeAttempt) setControlsLocked(false);
  }, 1000);
}
```

範例留 1 秒，讓正常完成的登入有機會先回應。實際接到畫面時，只在彈窗嘗試仍待定時，才讓 `focus` 或重新可見的事件安排解鎖。同一次返回可能同時收到這兩個事件，可以只安排一個 timer。元件卸載時，移除監聽器、清掉 timer 並讓目前的嘗試失效。每種登入方式都必須共用同一套嘗試識別碼，否則 A 和 B 仍可能各自把畫面更新成自己的結果。

`attemptId` 只管應用程式是否採用結果。如果 SDK 自己會更新全域登入狀態或綁定帳號，忽略 Promise 的回應無法撤銷那些操作。這類流程需要配合 SDK 的取消或序列化機制，並用真正的登入狀態確認結果。

這和[搜尋結果被舊請求覆蓋](/tech/stale-search-results)有相同的檢查點。每次非同步結果回來，要確認它是否仍屬於目前的操作。彈窗登入多了一個 UX 決定：在結果尚未確定時，使用者何時可以開始下一步？
