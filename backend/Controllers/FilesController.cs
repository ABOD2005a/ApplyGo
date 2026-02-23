using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Data;
using JobTracker.Api.DTOs;
using JobTracker.Api.Services;

namespace JobTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FilesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IStorageService _storage;

    public FilesController(AppDbContext db, IStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    private Guid GetUserId() => (Guid)HttpContext.Items["UserId"]!;

    [HttpPost("upload/{applicationId}")]
    public async Task<IActionResult> Upload(Guid applicationId, IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest("No file provided");

        if (file.Length > 10 * 1024 * 1024) // 10MB limit
            return BadRequest("File too large (max 10MB)");

        var userId = GetUserId();
        var app = await _db.JobApplications.FirstOrDefaultAsync(a => a.Id == applicationId && a.UserId == userId);
        if (app == null) return NotFound();

        var extension = Path.GetExtension(file.FileName);
        var fileName = $"{userId}/{applicationId}{extension}";

        using var stream = file.OpenReadStream();
        var url = await _storage.UploadFileAsync(fileName, stream, file.ContentType);

        app.CvUrl = url;
        app.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new FileUploadResponseDto(url));
    }
}
