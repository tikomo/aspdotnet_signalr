using Microsoft.AspNetCore.SignalR;

public class LearningHub : Hub
{
    public async Task SayHello(string name)
    {
        var safeName = string.IsNullOrWhiteSpace(name) ? "ゲスト" : name.Trim();
        // Caller は、この Hub メソッドを呼び出した接続だけを表します。
        await Clients.Caller.SendAsync("ReceiveGreeting", $"こんにちは、{safeName}さん！サーバーからの返事です。");
    }
}
