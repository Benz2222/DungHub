using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Jobs;

public sealed class CvService(IAppDbContext db)
{
    public async Task<IReadOnlyList<CvVersionDto>> ListAsync(CancellationToken ct) =>
        await db.CvVersions.AsNoTracking()
            .OrderByDescending(c => c.IsCurrent).ThenByDescending(c => c.UpdatedAt)
            .Select(c => new CvVersionDto(c.Id, c.Name, c.ContentText, c.IsCurrent, c.UpdatedAt))
            .ToListAsync(ct);

    public async Task<CvVersionDto> SaveAsync(Guid? id, SaveCvRequest request, CancellationToken ct)
    {
        var others = await db.CvVersions.Where(c => c.Id != id).ToListAsync(ct);
        CvVersion cv;
        if (id is null)
        {
            cv = new CvVersion { Name = request.Name, ContentText = request.ContentText };
            db.CvVersions.Add(cv);
        }
        else
        {
            cv = await FindAsync(id.Value, ct);
        }

        cv.Name = request.Name.Trim();
        cv.ContentText = request.ContentText.Trim();

        // There is always exactly one current CV as long as any CV exists.
        cv.IsCurrent = request.IsCurrent || !others.Any(c => c.IsCurrent);
        if (cv.IsCurrent)
        {
            others.ForEach(c => c.IsCurrent = false);
        }

        await db.SaveChangesAsync(ct);
        return new CvVersionDto(cv.Id, cv.Name, cv.ContentText, cv.IsCurrent, cv.UpdatedAt);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var cv = await FindAsync(id, ct);
        db.CvVersions.Remove(cv);
        if (cv.IsCurrent)
        {
            var next = await db.CvVersions.Where(c => c.Id != id).OrderByDescending(c => c.UpdatedAt).FirstOrDefaultAsync(ct);
            if (next is not null)
            {
                next.IsCurrent = true;
            }
        }

        await db.SaveChangesAsync(ct);
    }

    private async Task<CvVersion> FindAsync(Guid id, CancellationToken ct) =>
        await db.CvVersions.FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw new NotFoundException("Không tìm thấy CV này.");
}
