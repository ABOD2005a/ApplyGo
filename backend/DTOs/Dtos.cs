namespace JobTracker.Api.DTOs;

// Application DTOs
public record ApplicationDto(
    Guid Id,
    Guid UserId,
    string CompanyName,
    string JobTitle,
    string? JobUrl,
    string? Location,
    string? SalaryRange,
    string Status,
    string? Notes,
    string? CvUrl,
    string? AppliedDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<ContactDto>? Contacts,
    List<ReminderDto>? Reminders
);

public record CreateApplicationDto(
    string CompanyName,
    string JobTitle,
    string? JobUrl,
    string? Location,
    string? SalaryRange,
    string Status,
    string? Notes,
    string? AppliedDate
);

public record UpdateApplicationDto(
    string CompanyName,
    string JobTitle,
    string? JobUrl,
    string? Location,
    string? SalaryRange,
    string Status,
    string? Notes,
    string? AppliedDate
);

public record UpdateStatusDto(string Status);

// Contact DTOs
public record ContactDto(Guid Id, Guid ApplicationId, string Name, string? Role, string? Email, string? Phone, string? LinkedinUrl);
public record CreateContactDto(string Name, string? Role, string? Email, string? Phone, string? LinkedinUrl);

// Reminder DTOs
public record ReminderDto(
    Guid Id,
    Guid ApplicationId,
    Guid UserId,
    string Title,
    string? Message,
    DateTime RemindAt,
    bool IsSent,
    DateTime CreatedAt,
    ApplicationSummaryDto? Application
);

public record ApplicationSummaryDto(string CompanyName, string JobTitle);

public record CreateReminderDto(Guid ApplicationId, string Title, string? Message, DateTime RemindAt);

// User DTOs
public record SyncUserDto(string Email, string? Name, string? AvatarUrl, string? Provider);

// Stats DTOs
public record DashboardStatsDto(
    int Total,
    Dictionary<string, int> ByStatus,
    int ResponseRate,
    int ApplicationsThisWeek,
    int ApplicationsThisMonth,
    List<ApplicationDto> RecentActivity,
    List<DailyCountDto> DailyApplications
);

public record DailyCountDto(string Date, int Count);

// File upload response
public record FileUploadResponseDto(string Url);
