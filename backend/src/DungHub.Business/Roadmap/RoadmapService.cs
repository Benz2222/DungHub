using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Roadmap;

public sealed class RoadmapService(IAppDbContext db, TimeProvider time)
{
    /// <summary>
    /// Imports the seed once. After that the database is the source of truth, so a second run does nothing
    /// and tasks the user deleted do not come back.
    /// </summary>
    /// <param name="startOn">Moves the whole plan so that it starts on this day. Null keeps the dates of the seed.</param>
    public async Task<bool> ImportSeedAsync(IReadOnlyList<SeedPhase> seed, DateOnly? startOn, CancellationToken ct)
    {
        if (await db.RoadmapPhases.AnyAsync(ct))
        {
            return false;
        }

        var now = time.GetUtcNow();
        var shift = startOn is { } start ? start.DayNumber - seed.Min(p => p.StartDate).DayNumber : 0;
        foreach (var (phase, phaseIndex) in seed.Select((p, i) => (p, i)))
        {
            var entity = new RoadmapPhase
            {
                Title = phase.Title,
                StartDate = phase.StartDate.AddDays(shift),
                EndDate = phase.EndDate.AddDays(shift),
                IsParallel = phase.IsParallel,
                SortOrder = phaseIndex,
                SeedKey = phase.Key,
            };
            entity.Tasks.AddRange(phase.Tasks.Select((t, i) => new RoadmapTask
            {
                Title = t.Title,
                Link = t.Link,
                SortOrder = i,
                SeedKey = t.Key,
                CompletedAt = t.Completed ? now : null,
            }));
            db.RoadmapPhases.Add(entity);
        }

        await db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<RoadmapDto> GetAsync(CancellationToken ct)
    {
        var phases = await db.RoadmapPhases.AsNoTracking().Include(p => p.Tasks)
            .OrderBy(p => p.IsParallel).ThenBy(p => p.StartDate).ThenBy(p => p.SortOrder).ToListAsync(ct);
        var certificates = await db.Certificates.AsNoTracking()
            .OrderByDescending(c => c.IssuedOn).ThenBy(c => c.Name).ToListAsync(ct);
        var current = FindCurrent(phases, time.VietnamToday());

        return new RoadmapDto(
            [.. phases.Select(p => ToDto(p, p == current))],
            [.. certificates.Select(ToDto)]);
    }

    /// <summary>The phase whose dates contain today; before the start it is the first one, after the end the last one.</summary>
    public static RoadmapPhase? FindCurrent(IReadOnlyCollection<RoadmapPhase> phases, DateOnly today)
    {
        var sequential = phases.Where(p => !p.IsParallel).OrderBy(p => p.StartDate).ToList();
        return sequential.LastOrDefault(p => p.StartDate <= today) ?? sequential.FirstOrDefault();
    }

    public async Task<RoadmapPhaseDto> CreatePhaseAsync(SavePhaseRequest request, CancellationToken ct)
    {
        Check(request);
        var last = await db.RoadmapPhases.MaxAsync(p => (int?)p.SortOrder, ct) ?? -1;
        var phase = new RoadmapPhase { Title = request.Title.Trim(), SortOrder = last + 1 };
        Apply(phase, request);
        db.RoadmapPhases.Add(phase);
        await db.SaveChangesAsync(ct);
        return ToDto(phase, isCurrent: false);
    }

    public async Task<RoadmapPhaseDto> UpdatePhaseAsync(Guid id, SavePhaseRequest request, CancellationToken ct)
    {
        Check(request);
        var phase = await db.RoadmapPhases.Include(p => p.Tasks).FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Không tìm thấy giai đoạn này.");
        Apply(phase, request);
        await db.SaveChangesAsync(ct);
        return ToDto(phase, isCurrent: false);
    }

    /// <summary>Deletes the phase with its tasks. Certificates stay, without their task.</summary>
    public async Task DeletePhaseAsync(Guid id, CancellationToken ct)
    {
        var phase = await db.RoadmapPhases.Include(p => p.Tasks).FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Không tìm thấy giai đoạn này.");
        var taskIds = phase.Tasks.Select(t => t.Id).ToList();
        foreach (var certificate in await db.Certificates.Where(c => c.TaskId != null && taskIds.Contains(c.TaskId.Value)).ToListAsync(ct))
        {
            certificate.TaskId = null;
        }

        db.RoadmapPhases.Remove(phase);
        await db.SaveChangesAsync(ct);
    }

    private static void Check(SavePhaseRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new InvalidInputException("Giai đoạn cần có tên.");
        }

        if (request.EndDate < request.StartDate)
        {
            throw new InvalidInputException("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
        }

        if (request.EndDate.DayNumber - request.StartDate.DayNumber > 3 * 366)
        {
            throw new InvalidInputException("Một giai đoạn dài tối đa 3 năm.");
        }
    }

    private static void Apply(RoadmapPhase phase, SavePhaseRequest request)
    {
        phase.Title = request.Title.Trim();
        phase.StartDate = request.StartDate;
        phase.EndDate = request.EndDate;
        phase.IsParallel = request.IsParallel;
    }

    public async Task<RoadmapTaskDto> CreateTaskAsync(SaveTaskRequest request, CancellationToken ct)
    {
        await EnsurePhaseAsync(request.PhaseId, ct);
        var last = await db.RoadmapTasks.Where(t => t.PhaseId == request.PhaseId).MaxAsync(t => (int?)t.SortOrder, ct) ?? -1;
        var task = new RoadmapTask
        {
            PhaseId = request.PhaseId,
            Title = request.Title.Trim(),
            Link = request.Link.TrimToNull(),
            SortOrder = last + 1,
        };
        db.RoadmapTasks.Add(task);
        await db.SaveChangesAsync(ct);
        return ToDto(task);
    }

    public async Task<RoadmapTaskDto> UpdateTaskAsync(Guid id, SaveTaskRequest request, CancellationToken ct)
    {
        var task = await FindTaskAsync(id, ct);
        await EnsurePhaseAsync(request.PhaseId, ct);
        task.PhaseId = request.PhaseId;
        task.Title = request.Title.Trim();
        task.Link = request.Link.TrimToNull();
        await db.SaveChangesAsync(ct);
        return ToDto(task);
    }

    public async Task<RoadmapTaskDto> SetCompletionAsync(Guid id, bool completed, CancellationToken ct)
    {
        var task = await FindTaskAsync(id, ct);
        task.CompletedAt = completed ? task.CompletedAt ?? time.GetUtcNow() : null;
        await db.SaveChangesAsync(ct);
        return ToDto(task);
    }

    public async Task DeleteTaskAsync(Guid id, CancellationToken ct)
    {
        db.RoadmapTasks.Remove(await FindTaskAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    public async Task<CertificateDto> SaveCertificateAsync(Guid? id, SaveCertificateRequest request, CancellationToken ct)
    {
        if (request.IssuedOn > time.VietnamToday())
        {
            throw new InvalidInputException("Ngày cấp chứng chỉ không được ở tương lai.");
        }

        if (request.TaskId is { } taskId)
        {
            await FindTaskAsync(taskId, ct);
            if (await db.Certificates.AnyAsync(c => c.TaskId == taskId && c.Id != id, ct))
            {
                throw new ConflictException("Việc này đã gắn với một chứng chỉ khác.");
            }
        }

        Certificate certificate;
        if (id is null)
        {
            certificate = new Certificate { Name = request.Name, Issuer = request.Issuer };
            db.Certificates.Add(certificate);
        }
        else
        {
            certificate = await FindCertificateAsync(id.Value, ct);
        }

        certificate.TaskId = request.TaskId;
        certificate.Name = request.Name.Trim();
        certificate.Issuer = request.Issuer.Trim();
        certificate.IssuedOn = request.IssuedOn;
        certificate.CredentialUrl = request.CredentialUrl.TrimToNull();
        await db.SaveChangesAsync(ct);
        return ToDto(certificate);
    }

    public async Task DeleteCertificateAsync(Guid id, CancellationToken ct)
    {
        db.Certificates.Remove(await FindCertificateAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    private async Task EnsurePhaseAsync(Guid id, CancellationToken ct)
    {
        if (!await db.RoadmapPhases.AnyAsync(p => p.Id == id, ct))
        {
            throw new NotFoundException("Không tìm thấy giai đoạn này.");
        }
    }

    private async Task<RoadmapTask> FindTaskAsync(Guid id, CancellationToken ct) =>
        await db.RoadmapTasks.FirstOrDefaultAsync(t => t.Id == id, ct)
        ?? throw new NotFoundException("Không tìm thấy việc này.");

    private async Task<Certificate> FindCertificateAsync(Guid id, CancellationToken ct) =>
        await db.Certificates.FirstOrDefaultAsync(c => c.Id == id, ct)
        ?? throw new NotFoundException("Không tìm thấy chứng chỉ này.");

    private static RoadmapPhaseDto ToDto(RoadmapPhase phase, bool isCurrent)
    {
        var done = phase.Tasks.Count(t => t.CompletedAt is not null);
        var total = phase.Tasks.Count;
        return new RoadmapPhaseDto(
            phase.Id, phase.Title, phase.StartDate, phase.EndDate, phase.IsParallel, isCurrent,
            done, total, total == 0 ? 0 : done * 100 / total,
            [.. phase.Tasks.OrderBy(t => t.SortOrder).ThenBy(t => t.CreatedAt).Select(ToDto)]);
    }

    private static RoadmapTaskDto ToDto(RoadmapTask t) => new(t.Id, t.PhaseId, t.Title, t.Link, t.CompletedAt);

    private static CertificateDto ToDto(Certificate c) => new(c.Id, c.TaskId, c.Name, c.Issuer, c.IssuedOn, c.CredentialUrl);
}
