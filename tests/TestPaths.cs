namespace Aspire.Dev.Tests;

internal static class TestPaths
{
    public static string GetRepositoryRoot()
    {
        DirectoryInfo? directory = new(AppContext.BaseDirectory);
        while (directory is not null &&
               !File.Exists(Path.Combine(directory.FullName, "Aspire.Dev.slnx")))
        {
            directory = directory.Parent;
        }

        return directory?.FullName
            ?? throw new DirectoryNotFoundException("Could not locate the Aspire.Dev.slnx repository root.");
    }
}
