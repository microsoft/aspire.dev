namespace StaticHost.Tests;

public sealed class ApiSubdomainRedirectTests
{
    private const string OriginHost = "aspiredev-abc123.azurewebsites.net";

    [Theory]
    [InlineData("/")]
    [InlineData("/docs")]
    [InlineData("/Aspire.Hosting/IResource?view=net-9")]
    [InlineData("/?q=redis")]
    public async Task Api_host_redirects_any_path_and_query_to_the_api_reference(string pathAndQuery)
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync();

        using var response = await server.GetAsync($"https://api.aspire.dev{pathAndQuery}", clientIp: null);

        Assert.Equal(HttpStatusCode.MovedPermanently, response.StatusCode);
        Assert.Equal("https://aspire.dev/reference/api/", response.Headers.Location?.OriginalString);
    }

    [Theory]
    [InlineData("api.aspire.dev", "https://aspire.dev/reference/api/")]
    [InlineData("API.Aspire.Dev", "https://aspire.dev/reference/api/")]
    [InlineData("api.aspire.dev:443", "https://aspire.dev/reference/api/")]
    [InlineData("api.dev.aspire.dev", "https://dev.aspire.dev/reference/api/")]
    public async Task Forwarded_api_host_redirects_to_its_apex(string forwardedHost, string expectedLocation)
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync();

        using var response = await server.GetAsync(
            $"https://{OriginHost}/docs?tab=cli",
            forwardedHost);

        Assert.Equal(HttpStatusCode.MovedPermanently, response.StatusCode);
        Assert.Equal(expectedLocation, response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task Redirect_goes_straight_to_https_from_an_http_request()
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync(frameworkForwardedHeaders: true);

        using var response = await server.GetAsync(
            $"http://{OriginHost}/",
            forwardedHost: "api.aspire.dev",
            forwardedProto: "http");

        Assert.Equal(HttpStatusCode.MovedPermanently, response.StatusCode);
        Assert.Equal("https://aspire.dev/reference/api/", response.Headers.Location?.OriginalString);
    }

    [Theory]
    [InlineData("example.org")]
    [InlineData("*.example.org")]
    public async Task Untrusted_forwarded_api_host_is_not_redirected(string configuredHosts)
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync(forwardedHosts: configuredHosts);

        using var response = await server.GetAsync(
            $"https://{OriginHost}/docs",
            forwardedHost: "api.aspire.dev");

        Assert.Equal(HttpStatusCode.MovedPermanently, response.StatusCode);
        Assert.Equal($"https://{OriginHost}/docs/", response.Headers.Location?.OriginalString);
    }

    [Theory]
    [InlineData("https://api.example.org/docs")]
    [InlineData("https://api.aspire.dev.evil.example/docs")]
    [InlineData("https://api.notaspire.dev/docs")]
    [InlineData("https://aspire.dev/docs")]
    [InlineData("https://dev.aspire.dev/docs")]
    [InlineData("https://www.api.aspire.dev/docs")]
    public async Task Other_hosts_are_not_redirected_to_the_api_reference(string url)
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync();

        using var response = await server.GetAsync(url, clientIp: null);

        Assert.Equal(HttpStatusCode.MovedPermanently, response.StatusCode);
        Assert.Equal($"{url}/", response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task Forwarded_apex_host_is_not_redirected()
    {
        await using var server = await ForwardedHeadersTestServer.StartAsync();

        using var response = await server.GetAsync(
            $"https://{OriginHost}/echo",
            forwardedHost: "aspire.dev");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.StartsWith("https://aspire.dev|", await response.Content.ReadAsStringAsync());
    }
}
