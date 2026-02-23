using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Data;
using JobTracker.Api.DTOs;
using JobTracker.Api.Models;
using JobTracker.Api.Services;

namespace JobTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ApplicationsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IStorageService _storage;

    public ApplicationsController(AppDbContext db, IStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    private Guid? GetUserId()
    {
        var userIdObj = HttpContext.Items["UserId"];
        return userIdObj is Guid id ? id : null;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] string? search)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var query = _db.JobApplications
            .Include(a => a.Contacts)
            .Where(a => a.UserId == userId.Value);

        if (!string.IsNullOrEmpty(status))
            query = query.Where(a => a.Status == status);

        if (!string.IsNullOrEmpty(search))
            query = query.Where(a =>
                a.CompanyName.ToLower().Contains(search.ToLower()) ||
                a.JobTitle.ToLower().Contains(search.ToLower()));

        var apps = await query.OrderByDescending(a => a.UpdatedAt).ToListAsync();
        return Ok(apps.Select(a => MapToDto(a)));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = await _db.JobApplications
            .Include(a => a.Contacts)
            .Include(a => a.Reminders)
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);

        if (app == null) return NotFound();
        return Ok(MapToDto(app, includeReminders: true));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateApplicationDto dto)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = new JobApplication
        {
            UserId = userId.Value,
            CompanyName = dto.CompanyName,
            JobTitle = dto.JobTitle,
            JobUrl = dto.JobUrl,
            Location = dto.Location,
            SalaryRange = dto.SalaryRange,
            Status = dto.Status ?? "Wishlist",
            Notes = dto.Notes,
            AppliedDate = dto.AppliedDate != null ? DateOnly.Parse(dto.AppliedDate) : null,
        };
        _db.JobApplications.Add(app);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = app.Id }, MapToDto(app));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateApplicationDto dto)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = await _db.JobApplications
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);
        if (app == null) return NotFound();

        app.CompanyName = dto.CompanyName;
        app.JobTitle = dto.JobTitle;
        app.JobUrl = dto.JobUrl;
        app.Location = dto.Location;
        app.SalaryRange = dto.SalaryRange;
        app.Status = dto.Status;
        app.Notes = dto.Notes;
        app.AppliedDate = dto.AppliedDate != null ? DateOnly.Parse(dto.AppliedDate) : null;
        app.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(MapToDto(app));
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateStatusDto dto)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = await _db.JobApplications
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);
        if (app == null) return NotFound();

        app.Status = dto.Status;
        app.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok(MapToDto(app));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = await _db.JobApplications
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);
        if (app == null) return NotFound();

        _db.JobApplications.Remove(app);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static ApplicationDto MapToDto(JobApplication a, bool includeReminders = false) => new(
        a.Id, a.UserId, a.CompanyName, a.JobTitle, a.JobUrl, a.Location,
        a.SalaryRange, a.Status, a.Notes, a.CvUrl,
        a.AppliedDate?.ToString("yyyy-MM-dd"),
        a.CreatedAt, a.UpdatedAt,
        a.Contacts.Select(c => new ContactDto(c.Id, c.ApplicationId, c.Name, c.Role, c.Email, c.Phone, c.LinkedinUrl)).ToList(),
        includeReminders ? a.Reminders.Select(r => new ReminderDto(r.Id, r.ApplicationId, r.UserId, r.Title, r.Message, r.RemindAt, r.IsSent, r.CreatedAt, null)).ToList() : null
    );
}
