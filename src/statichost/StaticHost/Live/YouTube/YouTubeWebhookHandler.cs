using System.Security.Cryptography;
using System.Text;
using System.Xml.Linq;

namespace StaticHost.Live.YouTube;

/// <summary>
/// Pure helpers for the YouTube WebSub (PubSubHubbub) callbacks.
/// Kept separate from the endpoint for unit testability.
/// </summary>
public static class YouTubeWebhookHandler
{
    /// <summary>
    /// Validates the <c>X-Hub-Signature</c> header (<c>method=hexdigest</c>)
    /// using the shared secret and the method the hub states, as required by
    /// W3C WebSub §7.1. Accepts the WebSub-registered methods <c>sha1</c>,
    /// <c>sha256</c>, <c>sha384</c> and <c>sha512</c>; any other method is
    /// rejected. Constant-time comparison.
    /// </summary>
    /// <remarks>
    /// <c>sha1</c> is accepted because Google's hub (used by YouTube push
    /// notifications) implements PubSubHubbub 0.4, which mandates
    /// <c>X-Hub-Signature: sha1=...</c> and offers no way for a subscriber to
    /// request a stronger algorithm.
    /// </remarks>
    public static bool IsValidSignature(string secret, byte[] body, string signatureHeader)
    {
        if (string.IsNullOrEmpty(signatureHeader)) return false;
        var separator = signatureHeader.IndexOf('=');
        if (separator <= 0) return false;
        var method = signatureHeader.AsSpan(0, separator);
        var expectedHex = signatureHeader.AsSpan(separator + 1);

        var key = Encoding.UTF8.GetBytes(secret);
        byte[]? actual = method switch
        {
            // CodeQL [SM02200] Required by the external WebSub/PubSubHubbub 0.4 protocol: Google's hub (YouTube push notifications) signs payloads only with HMAC-SHA1. Used solely to authenticate third-party push payloads, not for confidentiality; compared in constant time.
            "sha1" => HMACSHA1.HashData(key, body),
            "sha256" => HMACSHA256.HashData(key, body),
            "sha384" => HMACSHA384.HashData(key, body),
            "sha512" => HMACSHA512.HashData(key, body),
            _ => null,
        };
        if (actual is null) return false;

        var actualHex = Convert.ToHexStringLower(actual);

        return CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(actualHex),
            Encoding.ASCII.GetBytes(expectedHex.ToString()));
    }

    /// <summary>
    /// Best-effort extraction of the YouTube video id from an Atom-feed payload.
    /// Returns null when the body isn't a recognisable Atom entry.
    /// </summary>
    public static string? ExtractVideoId(byte[] body)
    {
        try
        {
            using var ms = new MemoryStream(body);
            var doc = XDocument.Load(ms);
            XNamespace yt = "http://www.youtube.com/xml/schemas/2015";
            var videoId = doc.Descendants(yt + "videoId").FirstOrDefault()?.Value;

            return string.IsNullOrEmpty(videoId) ? null : videoId;
        }
        catch
        {
            return null;
        }
    }
}
