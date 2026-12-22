webix.ready(() => {
    webix.ui({ view: "scrollview", scroll: "y", body: { rows: [
        { template: "Step 3：サーバーでの更新を通知", type: "header" },
        { view: "label", id: "updateNotice", label: "最新データを表示しています" },
        { view: "label", id: "status", label: "接続中..." },
        { view: "button", id: "connect", value: "接続", disabled: true, click: myConnect },
        { view: "label", id: "count", label: "受信した通知: 0 回" },
        { view: "richselect", id: "refreshMode", label: "更新方法", value: "auto", options: [
            { id: "auto", value: "自動更新" },
            { id: "manual", value: "手動更新" }
        ] },
        { view: "button", id: "refreshButton", value: "最新データを取得", disabled: true, click: myRefreshItems },
        { cols: [ { view: "text", id: "name", label: "項目名" }, { view: "button", id: "add", value: "追加", width: 120, disabled: true, click: myAddItem } ] },
        { view: "datatable", id: "items", height: 200, autoConfig: false, columns: [
            { id: "id", header: "ID", width: 80 },
            { id: "name", header: "項目名", fillspace: true, format: webix.template.escape }
        ] },
        { view: "textarea", id: "activityLog", label: "動作ログ", height: 240, readonly: true }
    ] } });
    let count = 0;
    let requestNumber = 0;
    let changeVersion = 0;
    let hasUpdates = false;
    let hasConnected = false;
    $$("refreshMode").attachEvent("onChange", myChangeRefreshMode);
    const updatesHubConnection = new signalR.HubConnectionBuilder().withUrl("/updatesHub").withAutomaticReconnect().build();
    updatesHubConnection.on("ItemsChanged", () => {
        myAddLog("SignalR で ItemsChanged を受信しました");
        $$("count").setValue(`受信した通知: ${++count} 回`);
        myMarkUpdated();
    });
    updatesHubConnection.onreconnecting(() => {
        myAddLog("接続が切れました。再接続を試みます（onreconnecting）");
        mySetStatus("再接続中...", false);
    });
    updatesHubConnection.onreconnected(() => {
        myAddLog("再接続しました（onreconnected）");
        mySetStatus("接続済み", true);
        myMarkUpdated();
    });
    updatesHubConnection.onclose(() => {
        myAddLog("接続が終了しました（onclose）");
        mySetStatus("切断されました。「接続」を押してください", false);
        $$("connect").enable();
    });
    myConnect();
    async function myConnect() {
        if (updatesHubConnection.state !== signalR.HubConnectionState.Disconnected) return;
        $$("connect").disable();
        mySetStatus("接続中...", false);
        myAddLog("SignalR の接続を開始します（start）");
        try {
            await updatesHubConnection.start();
            myAddLog("SignalR に接続しました");
            mySetStatus("接続済み", true);
            if (hasConnected) {
                myMarkUpdated();
            } else {
                hasConnected = true;
                myRefreshItems();
            }
        } catch (error) {
            myAddLog(`接続に失敗しました: ${error.message}`);
            mySetStatus(`接続失敗: ${error.message}`, false);
            $$("connect").enable();
        }
    }
    function mySetStatus(text, connected) { $$("status").setValue(text); connected ? $$("add").enable() : $$("add").disable(); }
    function myAddLog(text) {
        const log = $$("activityLog");
        const time = new Date().toLocaleTimeString();
        log.setValue(log.getValue() + `[${time}] ${text}\n`);
    }
    function myMarkUpdated() {
        changeVersion++;
        hasUpdates = true;
        myUpdateNotice();
        $$("refreshButton").enable();
        if ($$("refreshMode").getValue() === "auto") {
            myAddLog("自動更新: 一覧を取得します");
            myRefreshItems();
        } else {
            myAddLog("手動更新: ボタンが押されるまで一覧を更新しません");
        }
    }
    function myUpdateNotice() {
        const notice = $$("updateNotice");
        const isManualUpdateWaiting = hasUpdates && $$("refreshMode").getValue() === "manual";
        notice.setValue(isManualUpdateWaiting
            ? "新しいデータがあります。「最新データを取得」を押してください"
            : hasUpdates ? "新しいデータがあります" : "最新データを表示しています");
        notice.$view.classList.toggle("update-waiting", isManualUpdateWaiting);
    }
    function myChangeRefreshMode(value) {
        myAddLog(value === "manual" ? "更新方法を手動更新に変更しました" : "更新方法を自動更新に変更しました");
        myUpdateNotice();
        if (value === "manual") {
            // 切り替え前に始まった取得が、手動モードの画面を更新しないようにします。
            requestNumber++;
        } else if (hasUpdates) {
            myRefreshItems();
        }
    }
    async function myRefreshItems() {
        const currentRequest = ++requestNumber;
        const versionAtStart = changeVersion;
        myAddLog("GET /api/items: 一覧の取得を開始します");
        try {
            const response = await fetch("/api/items", { cache: "no-store" });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const items = await response.json();
            // 古いリクエストの結果が新しい一覧を上書きしないようにします。
            if (currentRequest !== requestNumber) {
                myAddLog("古い取得結果を画面に反映せず破棄しました");
                return;
            }
            $$("items").clearAll(); $$("items").parse(items);
            myAddLog(`一覧を画面に反映しました（${items.length} 件）`);
            if (versionAtStart === changeVersion) {
                hasUpdates = false;
                myUpdateNotice();
                $$("refreshButton").disable();
            }
        } catch (error) {
            myAddLog(`一覧の取得に失敗しました: ${error.message}`);
            webix.message({ type: "error", text: "一覧を取得できませんでした" });
            console.error(error);
        }
    }
    async function myAddItem() {
        const name = $$("name").getValue().trim();
        if (!name) { webix.message("項目名を入力してください"); return; }
        try {
            myAddLog(`POST /api/items: 項目「${name}」の追加を要求します`);
            const response = await fetch("/api/items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            myAddLog("POST /api/items: サーバーから成功の応答を受け取りました");
            $$("name").setValue("");
        } catch (error) {
            myAddLog(`追加の要求に失敗しました: ${error.message}`);
            webix.message({ type: "error", text: "追加できませんでした" });
            console.error(error);
        }
    }
});
