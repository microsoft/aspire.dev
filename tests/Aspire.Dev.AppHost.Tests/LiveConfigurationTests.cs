using Aspire.Hosting;
using Aspire.Hosting.Azure;
using Aspire.Hosting.Dotnet;

namespace Aspire.Dev.AppHost.Tests;

public sealed class LiveConfigurationTests
{
    [Fact]
    public async Task ProductionConfiguration_UsesParametersAndReferencesKeyVault()
    {
        var builder = DistributedApplication.CreateBuilder(new DistributedApplicationOptions
        {
            Args = ["--publisher", "manifest"],
            DisableDashboard = true,
        });
        var secrets = builder.AddAzureKeyVault("secrets");
        var cache = builder.AddAzureManagedRedis("cache")
            .RunAsContainer();
        DirectoryInfo? repositoryRoot = new(AppContext.BaseDirectory);
        while (repositoryRoot is not null &&
               !File.Exists(Path.Combine(repositoryRoot.FullName, "Aspire.Dev.slnx")))
        {
            repositoryRoot = repositoryRoot.Parent;
        }

        if (repositoryRoot is null)
        {
            throw new DirectoryNotFoundException("Could not locate the Aspire.Dev.slnx repository root.");
        }

        var staticHostProject = Path.Combine(
            repositoryRoot.FullName, "src", "statichost", "StaticHost", "StaticHost.csproj");
        var website = builder.AddDotnetProject("aspiredev", staticHostProject)
            .WithReference(cache)
            .WithExternalHttpEndpoints()
            .WithProductionLiveStatus(builder, secrets);
        await using var app = builder.Build();

        var redis = Assert.Single(builder.Resources.OfType<AzureManagedRedisResource>());
        Assert.Same(cache.Resource, redis);
        Assert.Equal("cache", redis.Name);
        Assert.False(redis.UseAccessKeyAuthentication);
        Assert.Single(builder.Resources.OfType<DotnetProjectResource>());

        var vault = Assert.Single(builder.Resources.OfType<AzureKeyVaultResource>());
        Assert.Same(secrets.Resource, vault);
        Assert.Equal("secrets", vault.Name);
        Assert.Empty(builder.Resources.OfType<AzureKeyVaultSecretResource>());
        var template = vault.GetBicepTemplateString();
        Assert.Contains("Microsoft.KeyVault/vaults@", template, StringComparison.Ordinal);
        Assert.DoesNotContain("Microsoft.KeyVault/vaults/secrets", template, StringComparison.Ordinal);

        var expectedConfiguration = new Dictionary<string, string>
        {
            ["Live__PublicBaseUrl"] = "live-public-base-url",
            ["Live__CoalesceWindowMs"] = "live-coalesce-window-ms",
            ["Live__Twitch__ClientId"] = "live-twitch-client-id",
            ["Live__Twitch__ChannelLogin"] = "live-twitch-channel-login",
            ["Live__Twitch__ChannelId"] = "live-twitch-channel-id",
            ["Live__Twitch__ReconcileIntervalSeconds"] = "live-twitch-reconcile-interval-seconds",
            ["Live__YouTube__ChannelHandle"] = "live-youtube-channel-handle",
            ["Live__YouTube__ChannelId"] = "live-youtube-channel-id",
            ["Live__YouTube__PollingIntervalSeconds"] = "live-youtube-polling-interval-seconds",
            ["Live__YouTube__DiscoveryPollingIntervalSeconds"] = "live-youtube-discovery-polling-interval-seconds",
            ["Live__YouTube__OfflineConfirmationCount"] = "live-youtube-offline-confirmation-count",
        };
        var parameters = builder.Resources.OfType<ParameterResource>()
            .ToDictionary(parameter => parameter.Name);
        Assert.Equal(expectedConfiguration.Count, parameters.Count);
        Assert.All(parameters.Values, parameter => Assert.False(parameter.Secret));

        var environment = new Dictionary<string, object>();
        var context = new EnvironmentCallbackContext(
            builder.ExecutionContext, website.Resource, environment, CancellationToken.None);
        foreach (var annotation in website.Resource.Annotations.OfType<EnvironmentCallbackAnnotation>())
        {
            await annotation.Callback(context);
        }

        Assert.Contains("ConnectionStrings__cache", environment);
        Assert.Contains("ConnectionStrings__secrets", environment);

        foreach (var (key, parameterName) in expectedConfiguration)
        {
            Assert.Same(parameters[parameterName], environment[key]);
        }

        Assert.Equal(
            expectedConfiguration.Count,
            environment.Keys.Count(key => key.StartsWith("Live__", StringComparison.Ordinal)));
        foreach (var key in new[]
        {
            "Live__Twitch__ClientSecret",
            "Live__Twitch__WebhookSecret",
            "Live__YouTube__ApiKey",
            "Live__YouTube__WebhookSecret",
        })
        {
            Assert.DoesNotContain(key, environment);
        }

        var assignment = Assert.Single(
            website.Resource.Annotations.OfType<RoleAssignmentAnnotation>(),
            annotation => ReferenceEquals(annotation.Target, vault));
        Assert.Same(vault, assignment.Target);
        Assert.Equal("4633458b-17de-408a-b874-0445c86b69e6", Assert.Single(assignment.Roles).Id);

        Assert.Empty(
            website.Resource.Annotations.OfType<AzureAppServiceWebsiteCustomizationAnnotation>());
        Assert.Single(redis.Annotations.OfType<DefaultRoleAssignmentsAnnotation>());
    }
}
