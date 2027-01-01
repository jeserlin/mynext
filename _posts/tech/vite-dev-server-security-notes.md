---
title: 'Vite 開發伺服器安全筆記'
desc: '整理 Vite 開發伺服器公開漏洞公告的影響範圍，以及版本、連線入口和修補結果的檢查步驟。'
type: 'tech'
coverImage: '/assets/posts/tech/vite-dev-server-security-cover-square.webp'
date: '2027-01-01T00:00:00.000Z'
labels: ['vite', 'security', 'frontend']
---

前端開發常需要拿手機測試版面、分享還沒部署的頁面，或接收第三方服務的 webhook。VS Code Port Forwarding 和 ngrok 都能把本機服務暫時分享出去。當隧道設為公開，外部請求就能經由轉送抵達開發伺服器。若服務暴露了開發資料，或執行中的版本有漏洞，原本只在本機使用的資料也可能外洩。 <a href="https://code.visualstudio.com/docs/debugtest/port-forwarding" target="_blank" rel="noopener noreferrer">VS Code Port Forwarding</a> · <a href="https://ngrok.com/docs/gateway/endpoints/http" target="_blank" rel="noopener noreferrer">ngrok HTTP/S 端點文件</a>

## 公告的影響範圍

Vite 的開發伺服器會依請求即時解析和轉換模組，也會透過 WebSocket 傳送熱更新。以 CVE-2026-140097 為例，公告指出，使用受影響版本且明確對網路開放的開發伺服器，可能讓遠端請求觸發伺服器端程式碼執行。 <a href="https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7" target="_blank" rel="noopener noreferrer">Vite 官方安全公告</a>

盤點時，分別確認執行 `vite dev` 的服務與提供 `vite build` 產物的服務。若公告只涵蓋開發伺服器，檢查範圍依實際啟動指令與部署方式判定，包含以開發模式執行的預覽環境。 <a href="https://vite.dev/guide/cli" target="_blank" rel="noopener noreferrer">Vite 開發與建置指令</a>

## 確認套件版本

`package.json` 宣告允許安裝的版本範圍，鎖檔記錄解析出的版本，`node_modules` 則反映目前已安裝的版本。使用 npm 的專案可用以下指令檢查。

```bash
npm ls vite --all
npm explain vite
```

![npm ls vite --all 的依賴樹顯示 Storybook 與 Vitest 共用 Vite 8.4.6](/assets/posts/tech/vite-npm-ls.webp)

*此次檢查中，根專案宣告 Vite 為開發依賴，實際安裝版本為 8.4.6。Storybook 與 Vitest 下的 `deduped` 表示它們共用這份安裝。`npm explain vite` 可進一步查到各套件的版本需求與依賴關係。*

`npm ls` 列出依賴樹中的 Vite 版本，`npm explain` 顯示各版本由哪些套件引入。元件預覽或其他開發工具也可能間接依賴 Vite。確認來源後，將已安裝版本與鎖檔對照公告列出的受影響範圍及修補版本。 <a href="https://docs.npmjs.com/cli/commands/npm-ls" target="_blank" rel="noopener noreferrer">npm ls 文件</a> · <a href="https://docs.npmjs.com/cli/commands/npm-explain" target="_blank" rel="noopener noreferrer">npm explain 文件</a>

## 公開隧道與本機檔案存取

Vite 預設監聽 `localhost`，隧道仍可將外部請求轉送到本機服務。`server.allowedHosts` 檢查的是 HTTP 請求的 `Host` 欄位，訪客身分則由隧道或前置代理的存取規則驗證。因此，即使 `allowedHosts` 維持預設值，也要另外確認轉送網址對誰開放。 <a href="https://vite.dev/config/server-options#server-allowedhosts" target="_blank" rel="noopener noreferrer">Vite 伺服器選項</a> · <a href="https://code.visualstudio.com/docs/debugtest/port-forwarding" target="_blank" rel="noopener noreferrer">VS Code Port Forwarding</a>

如果漏洞可讓遠端請求在開發伺服器上執行程式碼，可能被讀取的檔案範圍取決於該程序的權限。只要程序有讀取權限，專案目錄外的檔案也可能受影響，例如使用者家目錄裡的設定檔或其他專案。評估影響時，應一併確認作業系統的檔案權限，以及容器或沙箱的隔離範圍。 <a href="https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7" target="_blank" rel="noopener noreferrer">Vite 官方安全公告</a>

## 如何降低分享風險

1. **依用途選入口。** 只需看頁面時，可使用有存取限制的預覽部署。需要即時測試時，只轉送用得到的服務和連接埠。若測試的是 webhook，可把公開入口限制在該路徑，並依服務提供者的方式驗證請求簽章。 <a href="https://ngrok.com/docs/gateway/traffic-policy/index" target="_blank" rel="noopener noreferrer">ngrok Traffic Policy</a>
2. **限制誰能連線。** VS Code 的轉送埠優先維持 `Private`。用 ngrok 分享給指定測試者時，可要求登入並允許指定帳號。分享前，用登出的瀏覽器確認未授權訪客無法直接看到頁面。 <a href="https://code.visualstudio.com/docs/debugtest/port-forwarding" target="_blank" rel="noopener noreferrer">VS Code Port Forwarding</a> · <a href="https://ngrok.com/docs/gateway/examples/oauth-protection" target="_blank" rel="noopener noreferrer">ngrok 端點登入保護</a>
3. **限制開發服務能讀到的資料。** 開啟隧道前，確認執行中的 Vite 已套用安全修補。使用測試資料，並將服務放在只掛載必要檔案的環境，例如只掛載該專案所需目錄的容器。 <a href="https://github.com/vitejs/vite/security/advisories" target="_blank" rel="noopener noreferrer">Vite 安全公告列表</a>
4. **測試完就關閉入口。** 停止連接埠轉送或關閉 ngrok 端點，再確認原本分享的網址已無法連到開發服務。 <a href="https://code.visualstudio.com/docs/debugtest/port-forwarding" target="_blank" rel="noopener noreferrer">VS Code Port Forwarding</a> · <a href="https://ngrok.com/docs/gateway/endpoints" target="_blank" rel="noopener noreferrer">ngrok 端點說明</a>

## 驗證修補結果

1. 把實際受影響的 Vite 版本更新到公告指定的修補版本，檢查鎖檔是否還留有其他受影響的副本。
2. 用更新後的鎖檔重裝並重啟開發伺服器。重新檢查套件版本，也確認仍在執行的預覽服務已換到新版本。
3. 確認頁面、熱更新和元件預覽正常，再執行正式建置與既有測試，檢查更新後的行為。
