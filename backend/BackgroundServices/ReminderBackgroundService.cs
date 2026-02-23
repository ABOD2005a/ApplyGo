using JobTracker.Api.Data;
using JobTracker.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace JobTracker.Api.BackgroundServices;

public class ReminderBackgroundService : BackgroundService
{
    private readonly IServiceProvider _services;
    private readonly ILogger<ReminderBackgroundService> _logger;
    private readonly TimeSpan _interval = TimeSpan.FromMinutes(1);

    public ReminderBackgroundService(IServiceProvider services, ILogger<ReminderBackgroundService> logger)
    {
        _services = services;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Reminder background service started");

        // Delay startup so the app fully initializes before hitting the DB
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessRemindersAsync();
            }
            catch (Exception ex)
            {
                // Log but never crash — will retry next interval
                _logger.LogError(ex, "Error processing reminders. Will retry in {Interval}.", _interval);
            }

            await Task.Delay(_interval, stoppingToken);
        }
    }

    private async Task ProcessRemindersAsync()
    {
        using var scope = _services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

        var dueReminders = await db.Reminders
            .Include(r => r.User)
            .Include(r => r.Application)
            .Where(r => !r.IsSent && r.RemindAt <= DateTime.UtcNow)
            .ToListAsync();

        foreach (var reminder in dueReminders)
        {
            if (reminder.User == null || reminder.Application == null) continue;

            await emailService.SendReminderEmailAsync(
                reminder.User.Email,
                reminder.User.Name ?? "there",
                reminder.Title,
                reminder.Message ?? "",
                reminder.Application.CompanyName,
                reminder.Application.JobTitle
            );

            reminder.IsSent = true;
            _logger.LogInformation("Sent reminder {Id} to {Email}", reminder.Id, reminder.User.Email);
        }

        if (dueReminders.Count > 0)
            await db.SaveChangesAsync();
    }
}
