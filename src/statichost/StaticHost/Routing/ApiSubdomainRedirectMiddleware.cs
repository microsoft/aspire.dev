namespace StaticHost.Routing;

/// <summary>
/// Sends every request on <c>api.aspire.dev</c> (or <c>api.{env}.aspire.dev</c>) to the
/// API reference overview on the matching apex host.
/// </summary>
internal sealed class ApiSubdomainRedirectMiddleware(RequestDelegate next)
{
    private const string Subdomain = "api.";
    private const string SiteDomain = "aspire.dev";
    private const string TargetPath = "/reference/api/";

    public Task InvokeAsync(HttpContext context)
    {
        // Request.Host is only the public host after the trusted forwarded-host check.
        if (!TryGetApexHost(context.Request.Host.Host, out var apexHost))
        {
            return next(context);
        }

        context.Response.Redirect($"https://{apexHost}{TargetPath}", permanent: true);
        return Task.CompletedTask;
    }

    private static bool TryGetApexHost(string host, out string apexHost)
    {
        apexHost = string.Empty;

        if (!host.StartsWith(Subdomain, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var remainder = host[Subdomain.Length..].ToLowerInvariant();
        if (remainder != SiteDomain && !remainder.EndsWith($".{SiteDomain}", StringComparison.Ordinal))
        {
            return false;
        }

        apexHost = remainder;
        return true;
    }
}
