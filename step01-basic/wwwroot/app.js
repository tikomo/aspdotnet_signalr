webix.ready(() => {
    webix.ui({ rows: [
        { template: "Step 1：サーバーから自分へ返事", type: "header" },
        { view: "label", id: "status", label: "接続中..." },
        { view: "button", id: "connect", value: "接続", disabled: true, click: myConnect },
        { view: "text", id: "name", label: "名前", value: "ゲスト" },
        { view: "button", id: "send", value: "サーバーに送る", disabled: true, click: mySend },
        { view: "textarea", id: "result", label: "返事", height: 120, readonly: true },
        { view: "textarea", id: "log", label: "動作ログ", height: 240, readonly: true }, {}
    ] });
    const learningHubConnection = new signalR.HubConnectionBuilder().withUrl("/learningHub").withAutomaticReconnect().build();
    // start より先に受信処理を登録します。
    learningHubConnection.on("ReceiveGreeting", message => {
        myAddLog(`ReceiveGreeting を受信: ${message}`);
        $$("result").setValue(message);
    });
    learningHubConnection.onreconnecting(() => {
        myAddLog("接続が切れました。再接続を試みます（onreconnecting）");
        mySetStatus("再接続中...", false);
    });
    learningHubConnection.onreconnected(() => {
        myAddLog("再接続しました（onreconnected）");
        mySetStatus("接続済み", true);
    });
    learningHubConnection.onclose(() => {
        myAddLog("接続が終了しました（onclose）");
        mySetStatus("切断されました。「接続」を押してください", false);
        $$("connect").enable();
    });
    myConnect();
    async function myConnect() {
        if (learningHubConnection.state !== signalR.HubConnectionState.Disconnected) return;
        $$("connect").disable();
        mySetStatus("接続中...", false);
        myAddLog("サーバーへの接続を開始します（start）");
        try {
            await learningHubConnection.start();
            myAddLog("サーバーに接続しました");
            mySetStatus("接続済み", true);
        } catch (error) {
            myAddLog(`接続に失敗しました: ${error.message}`);
            mySetStatus(`接続失敗: ${error.message}`, false);
            $$("connect").enable();
        }
    }
    function mySetStatus(text, connected) {
        $$("status").setValue(text);
        connected ? $$("send").enable() : $$("send").disable();
    }
    function myAddLog(text) {
        const log = $$("log");
        const time = new Date().toLocaleTimeString();
        log.setValue(log.getValue() + `[${time}] ${text}\n`);
    }
    async function mySend() {
        try {
            const name = $$("name").getValue();
            myAddLog(`SayHello を呼び出します。名前: ${name}`);
            await learningHubConnection.invoke("SayHello", name);
            myAddLog("SayHello の呼び出しが完了しました");
        } catch (error) {
            myAddLog(`送信に失敗しました: ${error.message}`);
            webix.message({ type: "error", text: "送信できませんでした" });
            console.error(error);
        }
    }
});
