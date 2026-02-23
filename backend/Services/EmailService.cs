using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace JobTracker.Api.Services;

public interface IEmailService
{
    Task SendReminderEmailAsync(string toEmail, string toName, string title, string message, string companyName, string jobTitle);
}

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendReminderEmailAsync(string toEmail, string toName, string title, string message, string companyName, string jobTitle)
    {
        try
        {
            var emailConfig = _config.GetSection("Email");
            var email = new MimeMessage();
            email.From.Add(new MailboxAddress(emailConfig["FromName"], emailConfig["FromAddress"]));
            email.To.Add(new MailboxAddress(toName, toEmail));
            email.Subject = $"⏰ Reminder: {title}";

            var bodyBuilder = new BodyBuilder
            {
                HtmlBody = $"""
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: #2563eb; padding: 24px; border-radius: 12px 12px 0 0;">
                            <h1 style="color: white; margin: 0; font-size: 20px;">⏰ Job Application Reminder</h1>
                        </div>
                        <div style="background: #f8fafc; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0;">
                            <h2 style="color: #1e293b; margin-top: 0;">{title}</h2>
                            <div style="background: white; padding: 16px; border-radius: 8px; border-left: 4px solid #2563eb; margin-bottom: 16px;">
                                <p style="margin: 0; color: #64748b; font-size: 14px;">Application</p>
                                <p style="margin: 4px 0 0; color: #1e293b; font-weight: 600;">{jobTitle} at {companyName}</p>
                            </div>
                            {(string.IsNullOrEmpty(message) ? "" : $"<p style='color: #475569;'>{message}</p>")}
                            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">Sent by Job Tracker — good luck with your application!</p>
                        </div>
                    </div>
                    """
            };

            email.Body = bodyBuilder.ToMessageBody();

            using var smtp = new SmtpClient();
            await smtp.ConnectAsync(
                emailConfig["SmtpHost"],
                int.Parse(emailConfig["SmtpPort"]!),
                SecureSocketOptions.StartTls
            );
            await smtp.AuthenticateAsync(emailConfig["Username"], emailConfig["Password"]);
            await smtp.SendAsync(email);
            await smtp.DisconnectAsync(true);

            _logger.LogInformation("Reminder email sent to {Email}", toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send reminder email to {Email}", toEmail);
        }
    }
}
