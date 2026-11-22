using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Timers;
using Microsoft.Extensions.Logging;

namespace Fase1;
public sealed class Fase1Host : BasePlugin {
    public override string ModuleName => "FASE1 · Asistencia CS2";
    public override string ModuleVersion => "1.0.0";
    private readonly HttpClient client = new() { Timeout = TimeSpan.FromSeconds(8) };
    private Guid? loaded;
    private string[] maps = [];
    private string state = "idle";
    private string configDirectory = "";
    private int busy;
    private bool active;

    public override void Load(bool hotReload) {
        var endpoint = Environment.GetEnvironmentVariable("FASE1_CONTROL_URL");
        var token = Environment.GetEnvironmentVariable("FASE1_AGENT_TOKEN");
        if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) ||
            (uri.Scheme != "https" && !uri.IsLoopback) || string.IsNullOrEmpty(token)) {
            Logger.LogError("Falta el enlace HTTPS o la credencial del control FASE1.");
            return;
        }
        client.BaseAddress = uri;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        configDirectory = Path.Combine(Server.GameDirectory, "csgo", "cfg", "fase1");
        active = true;
        AddTimer(5, Tick, TimerFlags.REPEAT);
    }
    public override void Unload(bool hotReload) { active = false; client.Dispose(); }

    private void Tick() {
        if (Interlocked.Exchange(ref busy, 1) != 0) return;
        try {
            var hostname = ConVar.Find("hostname")?.StringValue;
            var matching = loaded.HasValue && hostname == "FASE1-" + loaded.Value && maps.Contains(Server.MapName);
            // Read engine objects on the game thread. Only authenticated human Steam identities count.
            var ids = matching ? Utilities.GetPlayers()
                .Where(p => p.IsValid && !p.IsBot && !p.IsHLTV && p.Connected == PlayerConnectedState.PlayerConnected && p.TeamNum is 2 or 3)
                .Select(p => p.AuthorizedSteamID?.SteamId64.ToString()).OfType<string>().Distinct().ToArray() : [];
            _ = Poll(matching, ids, Server.MapName, DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ"));
        } catch(Exception e) { Interlocked.Exchange(ref busy, 0); Logger.LogWarning("Lectura CS2 fallida: {Error}", e.GetType().Name); }
    }
    private async Task Poll(bool matching, string[] ids, string map, string observed) {
        try {
            if (matching && state is "joining" or "loading" or "ready") {
                using var sample = await client.PostAsJsonAsync("", new { op="snapshot", lease=loaded, ids, map, observed });
                sample.EnsureSuccessStatusCode();
                var receipt = await sample.Content.ReadFromJsonAsync<JsonElement>();
                var resolution = receipt.GetProperty("state").GetString();
                if (resolution is "forfeit_a" or "forfeit_b") {
                    var leaseAtResolution = loaded;
                    Server.NextFrame(() => {
                        if (active && ConVar.Find("hostname")?.StringValue == "FASE1-" + leaseAtResolution)
                            Server.ExecuteCommand(resolution == "forfeit_a" ? "get5_endmatch team2" : "get5_endmatch team1");
                    });
                }
            }
            using var response = await client.PostAsJsonAsync("", new { op="claim" });
            response.EnsureSuccessStatusCode();
            var data = await response.Content.ReadFromJsonAsync<JsonElement>();
            var nextState = data.GetProperty("state").GetString() ?? "idle";
            if (nextState == "idle") { loaded = null; state = nextState; return; }
            var lease = data.GetProperty("lease").GetGuid();
            var config = data.GetProperty("config");
            var list = config.GetProperty("maplist").EnumerateArray().Select(m => m.GetString()!).ToArray();
            if ((nextState is "loading" or "joining") && loaded != lease) {
                var directory = configDirectory;
                Directory.CreateDirectory(directory);
                var file = Path.Combine(directory, "current.json");
                await File.WriteAllTextAsync(file + ".tmp", config.GetRawText());
                File.Move(file + ".tmp", file, true);
                Server.NextFrame(() => { if(active && ConVar.Find("hostname")?.StringValue != "FASE1-" + lease)
                    Server.ExecuteCommand("matchzy_loadmatch cfg/fase1/current.json"); });
            }
            loaded = lease; maps = list; state = nextState;
        } catch(Exception e) { if(active) Logger.LogWarning("Control FASE1 no disponible: {Error}", e.GetType().Name); }
        finally { Interlocked.Exchange(ref busy, 0); }
    }
}
