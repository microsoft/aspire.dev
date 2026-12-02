namespace StaticHost.Tests.Live;

public sealed class YouTubeWebhookHandlerTests
{
    private const string Secret = "yt-secret-xyz";
    private const string Payload = "hello youtube";

    // Known-answer HMAC-SHA1 of Payload keyed with Secret, as Google's hub sends it.
    // Produced offline with:
    // python -c "import hmac,hashlib;print(hmac.new(b'yt-secret-xyz', b'hello youtube', hashlib.sha1).hexdigest())"
    private const string PayloadSha1Signature = "d12dc82055137e0f741143094f5514d48ee01c2d";

    [Fact]
    public void IsValidSignature_AcceptsKnownSha1Signature()
    {
        var body = Encoding.UTF8.GetBytes(Payload);
        Assert.True(YouTubeWebhookHandler.IsValidSignature(Secret, body, $"sha1={PayloadSha1Signature}"));
    }

    [Fact]
    public void IsValidSignature_RejectsSha1SignatureForModifiedBody()
    {
        var tampered = Encoding.UTF8.GetBytes("hello YouTube");
        Assert.False(YouTubeWebhookHandler.IsValidSignature(Secret, tampered, $"sha1={PayloadSha1Signature}"));
    }

    [Theory]
    [InlineData("sha256")]
    [InlineData("sha384")]
    [InlineData("sha512")]
    public void IsValidSignature_RoundTripsSha2Methods(string method)
    {
        var body = Encoding.UTF8.GetBytes(Payload);
        var sig = ComputeSignature(method, Secret, body);
        Assert.True(YouTubeWebhookHandler.IsValidSignature(Secret, body, $"{method}={sig}"));
    }

    [Theory]
    [InlineData("sha256")]
    [InlineData("sha384")]
    [InlineData("sha512")]
    public void IsValidSignature_RejectsSha2SignatureForModifiedBody(string method)
    {
        var sig = ComputeSignature(method, Secret, Encoding.UTF8.GetBytes(Payload));
        var tampered = Encoding.UTF8.GetBytes("hello YouTube");
        Assert.False(YouTubeWebhookHandler.IsValidSignature(Secret, tampered, $"{method}={sig}"));
    }

    [Fact]
    public void IsValidSignature_RejectsSignatureLabelledWithDifferentMethod()
    {
        var body = Encoding.UTF8.GetBytes(Payload);
        var sha256 = ComputeSignature("sha256", Secret, body);
        Assert.False(YouTubeWebhookHandler.IsValidSignature(Secret, body, $"sha512={sha256}"));
        Assert.False(YouTubeWebhookHandler.IsValidSignature(Secret, body, $"sha256={PayloadSha1Signature}"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("sha256=abc")]
    [InlineData("md5=abc")]
    [InlineData("SHA1=d12dc82055137e0f741143094f5514d48ee01c2d")]
    [InlineData("=d12dc82055137e0f741143094f5514d48ee01c2d")]
    [InlineData("d12dc82055137e0f741143094f5514d48ee01c2d")]
    [InlineData("garbage")]
    public void IsValidSignature_RejectsUnsupportedOrEmptyHeaders(string header)
    {
        Assert.False(YouTubeWebhookHandler.IsValidSignature(Secret, Encoding.UTF8.GetBytes(Payload), header));
    }

    [Fact]
    public void ExtractVideoId_ReturnsIdFromAtomPayload()
    {
        var body = Encoding.UTF8.GetBytes("""
            <?xml version="1.0" encoding="UTF-8"?>
            <feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">
              <entry>
                <yt:videoId>dQw4w9WgXcQ</yt:videoId>
              </entry>
            </feed>
            """);
        Assert.Equal("dQw4w9WgXcQ", YouTubeWebhookHandler.ExtractVideoId(body));
    }

    [Fact]
    public void ExtractVideoId_ReturnsNullForNonAtomPayload()
    {
        Assert.Null(YouTubeWebhookHandler.ExtractVideoId(Encoding.UTF8.GetBytes("not xml at all")));
    }

    [Fact]
    public void ExtractVideoId_ReturnsNullWhenVideoIdMissing()
    {
        var body = Encoding.UTF8.GetBytes("""<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry/></feed>""");
        Assert.Null(YouTubeWebhookHandler.ExtractVideoId(body));
    }

    private static string ComputeSignature(string method, string secret, byte[] body)
    {
        var key = Encoding.UTF8.GetBytes(secret);
        var hash = method switch
        {
            "sha256" => HMACSHA256.HashData(key, body),
            "sha384" => HMACSHA384.HashData(key, body),
            "sha512" => HMACSHA512.HashData(key, body),
            _ => throw new ArgumentOutOfRangeException(nameof(method), method, null),
        };
        return Convert.ToHexStringLower(hash);
    }
}
