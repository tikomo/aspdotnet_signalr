# Step 1：接続と自分への返事

プログラムの構成と送受信の流れは [プログラムの作り](./プログラムの作り.md) を参照してください。

## 試す

1. `dotnet run --urls http://localhost:5101` をこのフォルダで実行し、 http://localhost:5101 を開きます。
2. 「接続済み」を確認し、名前を入力して「サーバーに送る」を押します。
3. サーバーからの返事が画面に表示されます。

## 読む順番

1. `Program.cs`：SignalR を登録し、`/learningHub` を Hub に対応づけます。
2. `LearningHub.cs`：`SayHello` が呼ばれたら `Clients.Caller` で呼び出し元だけに `ReceiveGreeting` を送ります。
3. `wwwroot/app.js`：自分で名前を付けた `learningHubConnection` を使い、`on` で受信処理を登録し、`start` で接続して、`invoke` で Hub を呼びます。
4. `wwwroot/index.html`：Webix と SignalR クライアントを読み込みます。

`withAutomaticReconnect()` は接続後に切断された場合の再接続を試みます。初回接続に失敗した場合や、自動再接続が終了した場合は「接続」ボタンで再試行できます。
