using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Interview;

public sealed class QuestionBankService(IAppDbContext db)
{
    public async Task<IReadOnlyList<QuestionDto>> ListAsync(CancellationToken ct) =>
        await db.InterviewQuestions.AsNoTracking().OrderBy(q => q.Topic).ThenBy(q => q.CreatedAt)
            .Select(q => new QuestionDto(q.Id, q.Topic, q.Question, q.MyAnswer)).ToListAsync(ct);

    public async Task<QuestionDto> SaveAsync(Guid? id, SaveQuestionRequest request, CancellationToken ct)
    {
        InterviewQuestion question;
        if (id is null)
        {
            question = new InterviewQuestion { Topic = request.Topic, Question = request.Question };
            db.InterviewQuestions.Add(question);
        }
        else
        {
            question = await FindAsync(id.Value, ct);
        }

        question.Topic = request.Topic.Trim();
        question.Question = request.Question.Trim();
        question.MyAnswer = request.MyAnswer.TrimToNull();
        await db.SaveChangesAsync(ct);
        return new QuestionDto(question.Id, question.Topic, question.Question, question.MyAnswer);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        db.InterviewQuestions.Remove(await FindAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    private async Task<InterviewQuestion> FindAsync(Guid id, CancellationToken ct) =>
        await db.InterviewQuestions.FirstOrDefaultAsync(q => q.Id == id, ct) ?? throw new NotFoundException("Không tìm thấy câu hỏi này.");
}
