using Microsoft.AspNetCore.SignalR;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSignalR();
// シングルトンはアプリ実行中、すべてのリクエストで同じ一覧を共有します。
builder.Services.AddSingleton<ItemStore>();
var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapHub<UpdatesHub>("/updatesHub");

app.MapGet("/api/items", (ItemStore store) => Results.Ok(store.GetAll()));
app.MapPost("/api/items", async (NewItem input, ItemStore store, IHubContext<UpdatesHub> myUpdatesHubContext) =>
{
    if (string.IsNullOrWhiteSpace(input.Name)) return Results.BadRequest("項目名を入力してください。");
    var item = store.Add(input.Name.Trim());
    // データ更新後、Hub の外から接続中のクライアントへ通知します。
    await myUpdatesHubContext.Clients.All.SendAsync("ItemsChanged");
    return Results.Ok(item);
});
app.Run();

public record Item(int Id, string Name);
public record NewItem(string? Name);
public class ItemStore
{
    private readonly Lock _lock = new();
    private readonly List<Item> _items = new();
    private int _nextId = 1;
    public Item[] GetAll() { lock (_lock) return _items.ToArray(); }
    public Item Add(string name)
    {
        lock (_lock)
        {
            var item = new Item(_nextId++, name);
            _items.Add(item);
            return item;
        }
    }
}
