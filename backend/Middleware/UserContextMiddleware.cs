using JobTracker.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace JobTracker.Api.Middleware;

public class UserContextMiddleware
{
    private readonly RequestDelegate _next;

    public UserContextMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, AppDbContext db)
    {
        if (context.Request.Method == "OPTIONS")
        {
            await _next(context);
            return;
        }

        var email = context.Request.Headers["X-User-Email"].FirstOrDefault();

        if (!string.IsNullOrEmpty(email))
        {
            try
            {
                var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
                if (user != null)
                {
                    context.Items["UserId"] = user.Id;
                    context.Items["UserEmail"] = user.Email;
                }
            }
            catch (Exception ex)
            {
                var logger = context.RequestServices.GetRequiredService<ILogger<UserContextMiddleware>>();
                logger.LogError(ex, "Error loading user context for {Email}", email);
            }
        }

        await _next(context);
    }
}

public static class UserContextMiddlewareExtensions
{
    public static IApplicationBuilder UseUserContext(this IApplicationBuilder app)
        => app.UseMiddleware<UserContextMiddleware>();
}
