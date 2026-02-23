using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Models;

namespace JobTracker.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<JobApplication> JobApplications { get; set; }
    public DbSet<Contact> Contacts { get; set; }
    public DbSet<Reminder> Reminders { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>().ToTable("users");
        modelBuilder.Entity<JobApplication>().ToTable("job_applications");
        modelBuilder.Entity<Contact>().ToTable("contacts");
        modelBuilder.Entity<Reminder>().ToTable("reminders");

        // User
        modelBuilder.Entity<User>(e =>
        {
            e.Property(u => u.Id).HasColumnName("id");
            e.Property(u => u.Email).HasColumnName("email");
            e.Property(u => u.Name).HasColumnName("name");
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.CreatedAt).HasColumnName("created_at");
            e.Property(u => u.AvatarUrl).HasColumnName("avatar_url");
        });

        // JobApplication
        modelBuilder.Entity<JobApplication>(e =>
        {
            e.Property(a => a.Id).HasColumnName("id");
            e.Property(a => a.UserId).HasColumnName("user_id");
            e.Property(a => a.CompanyName).HasColumnName("company_name");
            e.Property(a => a.JobTitle).HasColumnName("job_title");
            e.Property(a => a.JobUrl).HasColumnName("job_url");
            e.Property(a => a.Location).HasColumnName("location");
            e.Property(a => a.SalaryRange).HasColumnName("salary_range");
            e.Property(a => a.Status).HasColumnName("status");
            e.Property(a => a.Notes).HasColumnName("notes");
            e.Property(a => a.CvUrl).HasColumnName("cv_url");
            e.Property(a => a.AppliedDate).HasColumnName("applied_date");
            e.Property(a => a.CreatedAt).HasColumnName("created_at");
            e.Property(a => a.UpdatedAt).HasColumnName("updated_at");

            e.HasOne(a => a.User)
             .WithMany(u => u.Applications)
             .HasForeignKey(a => a.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // Contact
        modelBuilder.Entity<Contact>(e =>
        {
            e.Property(c => c.Id).HasColumnName("id");
            e.Property(c => c.ApplicationId).HasColumnName("application_id");
            e.Property(c => c.Name).HasColumnName("name");
            e.Property(c => c.Role).HasColumnName("role");
            e.Property(c => c.Email).HasColumnName("email");
            e.Property(c => c.Phone).HasColumnName("phone");
            e.Property(c => c.LinkedinUrl).HasColumnName("linkedin_url");

            e.HasOne(c => c.Application)
             .WithMany(a => a.Contacts)
             .HasForeignKey(c => c.ApplicationId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // Reminder
        modelBuilder.Entity<Reminder>(e =>
        {
            e.Property(r => r.Id).HasColumnName("id");
            e.Property(r => r.ApplicationId).HasColumnName("application_id");
            e.Property(r => r.UserId).HasColumnName("user_id");
            e.Property(r => r.Title).HasColumnName("title");
            e.Property(r => r.Message).HasColumnName("message");
            e.Property(r => r.RemindAt).HasColumnName("remind_at");
            e.Property(r => r.IsSent).HasColumnName("is_sent");
            e.Property(r => r.CreatedAt).HasColumnName("created_at");

            e.HasOne(r => r.Application)
             .WithMany(a => a.Reminders)
             .HasForeignKey(r => r.ApplicationId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(r => r.User)
             .WithMany(u => u.Reminders)
             .HasForeignKey(r => r.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });
    }
}