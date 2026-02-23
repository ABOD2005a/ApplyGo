using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Data;
using JobTracker.Api.DTOs;
using JobTracker.Api.Models;

namespace JobTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RemindersController : ControllerBase
{
    private readonly AppDbContext _db;

    public RemindersController(AppDbContext db) => _db = db;

    private Guid? GetUserId()
    {
        var userIdObj = HttpContext.Items["UserId"];
        return userIdObj is Guid id ? id : null;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var reminders = await _db.Reminders
            .Include(r => r.Application)
            .Where(r => r.UserId == userId.Value)
            .OrderBy(r => r.RemindAt)
            .ToListAsync();

        return Ok(reminders.Select(r => new ReminderDto(
            r.Id, r.ApplicationId, r.UserId, r.Title, r.Message, r.RemindAt, r.IsSent, r.CreatedAt,
            r.Application != null ? new ApplicationSummaryDto(r.Application.CompanyName, r.Application.JobTitle) : null
        )));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReminderDto dto)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var app = await _db.JobApplications
            .FirstOrDefaultAsync(a => a.Id == dto.ApplicationId && a.UserId == userId.Value);
        if (app == null) return NotFound("Application not found");

        var reminder = new Reminder
        {
            UserId = userId.Value,
            ApplicationId = dto.ApplicationId,
            Title = dto.Title,
            Message = dto.Message,
            RemindAt = dto.RemindAt.ToUniversalTime(),
        };
        _db.Reminders.Add(reminder);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new ReminderDto(
            reminder.Id, reminder.ApplicationId, reminder.UserId,
            reminder.Title, reminder.Message, reminder.RemindAt,
            reminder.IsSent, reminder.CreatedAt,
            new ApplicationSummaryDto(app.CompanyName, app.JobTitle)
        ));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var reminder = await _db.Reminders
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId.Value);
        if (reminder == null) return NotFound();

        _db.Reminders.Remove(reminder);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
