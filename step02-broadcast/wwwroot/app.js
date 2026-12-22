webix.ready(() => {
    webix.ui({ view: "scrollview", scroll: "y", body: { rows: [
        { template: "Step 2：全画面にメッセージを通知", type: "header" },
        { view: "label", id: "status", label: "接続中..." },
        { view: "button", id: "connect", value: "接続", disabled: true, click: myConnect },
        { view: "text", id: "name", label: "名前", value: "ゲスト" },
        { view: "text", id: "message", label: "メッセージ" },
        { view: "button", id: "send", value: "全画面に送る", disabled: true, click: mySend },
        { view: "textarea", id: "log", label: "受信ログ", height: 160, readonly: true },
        { view: "textarea", id: "activityLog", label: "動作ログ", height: 240, readonly: true }
    ] } });
    const chatHubConnection = new signalR.HubConnectionBuilder().withUrl("/chatHub").withAutomaticReconnect().build();
    chatHubConnection.on("ReceiveMessage", (name, message) => {
        myAddLog(`ReceiveMessage を受信: ${name}: ${message}`);
        const log = $$("log");
        log.setValue(log.getValue() + `${name}: ${message}\n`);
    });
    chatHubConnection.onreconnecting(() => {
        myAddLog("接続が切れました。再接続を試みます（onreconnecting）");
        mySetStatus("再接続中...", false);
    });
    chatHubConnection.onreconnected(() => {
        myAddLog("再接続しました（onreconnected）");
        mySetStatus("接続済み", true);
    });
    chatHubConnection.onclose(() => {
        myAddLog("接続が終了しました（onclose）");
        mySetStatus("切断されました。「接続」を押してください", false);
        $$("connect").enable();
    });
    myConnect();
    async function myConnect() {
        if (chatHubConnection.state !== signalR.HubConnectionState.Disconnected) return;
        $$("connect").disable();
        mySetStatus("接続中...", false);
        myAddLog("サーバーへの接続を開始します（start）");
        try {
            await chatHubConnection.start();
            myAddLog("サーバーに接続しました");
            mySetStatus("接続済み", true);
        } catch (error) {
            myAddLog(`接続に失敗しました: ${error.message}`);
            mySetStatus(`接続失敗: ${error.message}`, false);
            $$("connect").enable();
        }
    }
    function mySetStatus(text, connected) { $$("status").setValue(text); connected ? $$("send").enable() : $$("send").disable(); }
    function myAddLog(text) {
        const log = $$("activityLog");
        const time = new Date().toLocaleTimeString();
        log.setValue(log.getValue() + `[${time}] ${text}\n`);
    }
    async function mySend() {
        const message = $$("message").getValue().trim();
        if (!message) { webix.message("メッセージを入力してください"); return; }
        try {
            const name = $$("name").getValue();
            myAddLog(`SendMessage を呼び出します。名前: ${name}、メッセージ: ${message}`);
            await chatHubConnection.invoke("SendMessage", name, message);
            myAddLog("SendMessage の呼び出しが完了しました");
            $$("message").setValue("");
        } catch (error) {
            myAddLog(`送信に失敗しました: ${error.message}`);
            webix.message({ type: "error", text: "送信できませんでした" });
            console.error(error);
        }
    }
});
