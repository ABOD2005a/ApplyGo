using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JobTracker.Api.Data;
using JobTracker.Api.DTOs;
using JobTracker.Api.Models;

namespace JobTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db) => _db = db;

    [HttpPost("sync")]
    public async Task<IActionResult> Sync([FromBody] SyncUserDto dto)
    {
        if (string.IsNullOrEmpty(dto.Email))
            return BadRequest("Email is required");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
        if (user == null)
        {
            user = new User
            {
                Email = dto.Email,
                Name = dto.Name,
                AvatarUrl = dto.AvatarUrl,
            };
            _db.Users.Add(user);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Sync), new { id = user.Id }, new { user.Id, user.Email, user.Name });
        }

        // Update name/avatar on each login
        user.Name = dto.Name ?? user.Name;
        user.AvatarUrl = dto.AvatarUrl ?? user.AvatarUrl;
        await _db.SaveChangesAsync();

        return Ok(new { user.Id, user.Email, user.Name });
    }
}
