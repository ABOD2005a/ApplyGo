using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Data;
using JobTracker.Api.DTOs;

namespace JobTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StatsController : ControllerBase
{
    private readonly AppDbContext _db;

    public StatsController(AppDbContext db) => _db = db;

    private Guid? GetUserId()
    {
        var userIdObj = HttpContext.Items["UserId"];
        return userIdObj is Guid id ? id : null;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard()
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized("User not authenticated");

        var now = DateTime.UtcNow;
        var monthAgo = now.AddDays(-30);
        var monthStart = new DateTime(now.Year, now.Month, 1);
        var weekStart = now.AddDays(-(int)now.DayOfWeek);

        var allApps = await _db.JobApplications
            .Where(a => a.UserId == userId.Value)
            .Include(a => a.Contacts)
            .ToListAsync();

        var statuses = new[] { "Wishlist", "Applied", "Phone Screen", "Interview", "Offer", "Rejected", "Accepted" };
        var byStatus = statuses.ToDictionary(s => s, s => allApps.Count(a => a.Status == s));

        var applied = allApps.Count(a => a.Status != "Wishlist");
        var responded = allApps.Count(a => a.Status is "Phone Screen" or "Interview" or "Offer" or "Accepted");
        var responseRate = applied > 0 ? (int)Math.Round((double)responded / applied * 100) : 0;

        var daily = Enumerable.Range(0, 30)
            .Select(i => monthAgo.AddDays(i).Date)
            .Select(date => new DailyCountDto(
                date.ToString("MMM d"),
                allApps.Count(a => a.CreatedAt.Date == date)
            ))
            .ToList();

        var recent = allApps.OrderByDescending(a => a.UpdatedAt).Take(5)
            .Select(a => new ApplicationDto(
                a.Id, a.UserId, a.CompanyName, a.JobTitle, a.JobUrl, a.Location,
                a.SalaryRange, a.Status, a.Notes, a.CvUrl,
                a.AppliedDate?.ToString("yyyy-MM-dd"),
                a.CreatedAt, a.UpdatedAt, null, null
            )).ToList();

        return Ok(new DashboardStatsDto(
            Total: allApps.Count,
            ByStatus: byStatus,
            ResponseRate: responseRate,
            ApplicationsThisWeek: allApps.Count(a => a.CreatedAt >= weekStart),
            ApplicationsThisMonth: allApps.Count(a => a.CreatedAt >= monthStart),
            RecentActivity: recent,
            DailyApplications: daily
        ));
    }
}
