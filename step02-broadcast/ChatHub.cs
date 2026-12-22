using Microsoft.AspNetCore.SignalR;

public class ChatHub : Hub
{
    public async Task SendMessage(string name, string message)
    {
        if (string.IsNullOrWhiteSpace(message)) return;
        var sender = string.IsNullOrWhiteSpace(name) ? "ゲスト" : name.Trim();
        // All は送信者自身も含めた、接続中の全クライアントです。
        await Clients.All.SendAsync("ReceiveMessage", sender, message.Trim());
    }
}
