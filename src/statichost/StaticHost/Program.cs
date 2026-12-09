using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults();
builder.AddForwardedClientIp();

// Production supplies the vault reference; local Aspire runs intentionally do not.
if (builder.Configuration.GetConnectionString("secrets") is not null)
{
    builder.Configuration.AddAzureKeyVaultSecrets("secrets");
}

// Background workers are non-essential; a failure is logged but must not take the site down.
builder.Services.Configure<HostOptions>(options =>
    options.BackgroundServiceExceptionBehavior = BackgroundServiceExceptionBehavior.Ignore);

builder.AddLiveStatus();
builder.Services.AddSiteFiles();

builder.Services.AddHsts(options =>
{
    options.Preload = true;
    options.IncludeSubDomains = true;
    options.MaxAge = TimeSpan.FromDays(180);
});

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddOpenApi("v1");
}

await using var app = builder.Build();

// Restore the Front Door client IP before telemetry or any middleware reads it.
app.UseForwardedClientIp();

// api.aspire.dev has no content of its own: send it straight to the HTTPS API reference.
app.UseApiSubdomainRedirect();

// Only enable HSTS in production
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseHttpsRedirection();

// Resolve request casing before any middleware rewrites or matches the static path.
app.UseCanonicalPathRedirects();

// Untranslated locale routes (e.g. /de/get-started/) aren't built: serve the English
// page in place. This rewrites Request.Path, so it runs before agent readiness (which
// maps the path to its .md companion), UseDefaultFiles, and UseRouting.
app.UseLocaleFallback();

// Agent-readiness middlewares MUST run before UseDefaultFiles + UseRouting:
//   * UseDefaultFiles rewrites /foo/ -> /foo/index.html, breaking .md-companion mapping.
//   * A path rewrite after UseRouting wouldn't re-trigger endpoint selection.
// MarkdownNegotiationMiddleware short-circuits to serve the .md body directly;
// LinkHeaderMiddleware attaches a Link header on HTML 2xx responses via OnStarting.
app.UseAgentReadiness();

app.UseDefaultFiles();

// add routing after default files, so the default file middleware can modify the path first
app.UseRouting();

app.UseStatusCodePages(async context =>
{
    var response = context.HttpContext.Response;
    if (response is { StatusCode: 404, HasStarted: false })
    {
        var env = context.HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();

        var notFoundPath = Path.Combine(env.WebRootPath ?? string.Empty, "404.html");

        if (File.Exists(notFoundPath))
        {
            // Ensure the 404 page itself is not cached aggressively so new deployments update quickly
            response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
            response.Headers.Pragma = "no-cache";
            response.Headers.Expires = "0";
            response.ContentType = "text/html; charset=utf-8";

            await response.SendFileAsync(notFoundPath);
        }
    }
});

// Ensure text/plain responses include UTF-8 charset to fix encoding issues with .txt files
app.Use(async (context, next) =>
{
    // Fixes https://github.com/microsoft/aspire.dev/issues/300
    context.Response.OnStarting(() =>
    {
        if (context.Response.ContentType is "text/plain")
        {
            context.Response.ContentType = "text/plain; charset=utf-8";
        }
        return Task.CompletedTask;
    });

    await next();
});

// The site's files. Requests that matched an endpoint below (health, downloads, live status)
// pass through to it; a file that does not exist falls through to the 404 page above.
app.UseSiteFiles();

app.MapGet("/healthz", (HttpContext context) =>
{
    // A health probe must always reach the origin, never a cached copy.
    context.Response.Headers.CacheControl = "no-store";
    return Results.Ok();
});

// Live-status API + WebSocket + webhooks. Azure Front Door does not relay Server-Sent
// Events, but it does relay WebSockets (the route must not enable caching).
app.UseWebSockets(new WebSocketOptions
{
    KeepAliveInterval = LiveStatusEndpointRouteBuilderExtensions.WebSocketKeepAliveInterval,
});
app.MapLiveStatus();

// OpenAPI + Scalar API reference (with custom Aspire-brand theme) in dev.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference("/scalar/v1", options =>
    {
        options.WithTitle("aspire.dev API")
               .WithTheme(ScalarTheme.None);

        var brandPath = Path.Combine(AppContext.BaseDirectory, "aspire-brand.css");
        var themePath = Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "scalar", "aspire-theme.css");
        options.WithCustomCss(string.Concat(
            File.ReadAllText(brandPath),
            Environment.NewLine,
            File.ReadAllText(themePath)));
    });
}

app.MapGet("/install.ps1", (HttpContext context, OneDSTelemetryService telemetry) =>
{
    telemetry.TrackDownload(context, "install.ps1");

    return Results.Redirect("https://aka.ms/aspire/get/install.ps1");
});

app.MapGet("/install.sh", (HttpContext context, OneDSTelemetryService telemetry) =>
{
    telemetry.TrackDownload(context, "install.sh");

    return Results.Redirect("https://aka.ms/aspire/get/install.sh");
});

await app.RunAsync();
