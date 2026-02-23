using Supabase;

namespace JobTracker.Api.Services;

public interface IStorageService
{
    Task<string> UploadFileAsync(string fileName, Stream fileStream, string contentType);
    Task DeleteFileAsync(string fileName);
}

public class SupabaseStorageService : IStorageService
{
    private readonly IConfiguration _config;
    private readonly ILogger<SupabaseStorageService> _logger;

    public SupabaseStorageService(IConfiguration config, ILogger<SupabaseStorageService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task<string> UploadFileAsync(string fileName, Stream fileStream, string contentType)
    {
        var supabaseUrl = _config["Supabase:Url"]!;
        var serviceRoleKey = _config["Supabase:ServiceRoleKey"]!;
        var bucket = _config["Supabase:BucketName"] ?? "cvs";

        var client = new Client(supabaseUrl, serviceRoleKey);
        await client.InitializeAsync();

        using var ms = new MemoryStream();
        await fileStream.CopyToAsync(ms);
        var bytes = ms.ToArray();

        var response = await client.Storage
            .From(bucket)
            .Upload(bytes, fileName, new Supabase.Storage.FileOptions { ContentType = contentType, Upsert = true });

        var publicUrl = client.Storage.From(bucket).GetPublicUrl(fileName);
        _logger.LogInformation("Uploaded file {FileName} to Supabase", fileName);
        return publicUrl;
    }

    public async Task DeleteFileAsync(string fileName)
    {
        var supabaseUrl = _config["Supabase:Url"]!;
        var serviceRoleKey = _config["Supabase:ServiceRoleKey"]!;
        var bucket = _config["Supabase:BucketName"] ?? "cvs";

        var client = new Client(supabaseUrl, serviceRoleKey);
        await client.InitializeAsync();
        await client.Storage.From(bucket).Remove(new List<string> { fileName });
    }
}
