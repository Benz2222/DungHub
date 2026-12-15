using System.Threading.Channels;
using System.Threading.RateLimiting;
using DungHub.Business.Common;

namespace DungHub.Api.Infrastructure;

/// <summary>
/// Sends account emails after the request has been answered. The answer then takes the same time whether or not
/// the address has an account, and a slow mail server does not hold up signing up.
/// </summary>
public sealed class MailQueue(IEmailSender email, ILogger<MailQueue> logger) : BackgroundService
{
    private const int MailsPerAddress = 5;

    private readonly Channel<Mail> _mails = Channel.CreateBounded<Mail>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropWrite });

    /// <summary>Counted per address, so nobody can fill someone else's inbox by asking from many places.</summary>
    private readonly PartitionedRateLimiter<string> _perAddress = PartitionedRateLimiter.Create<string, string>(to =>
        RateLimitPartition.GetFixedWindowLimiter(
            to.ToUpperInvariant(), _ => new FixedWindowRateLimiterOptions { PermitLimit = MailsPerAddress, Window = TimeSpan.FromMinutes(10) }));

    public bool IsConfigured => email.IsConfigured;

    public void Enqueue(string to, string subject, string body)
    {
        using var lease = _perAddress.AttemptAcquire(to);
        if (lease.IsAcquired)
        {
            _mails.Writer.TryWrite(new Mail(to, subject, body));
        }
        else
        {
            logger.LogWarning("Too many account emails to one address; this one is skipped");
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var mail in _mails.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                await email.SendAsync(mail.To, mail.Subject, mail.Body, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                // The user can ask for another code.
                logger.LogWarning(ex, "Sending an account email failed");
            }
        }
    }

    public override void Dispose()
    {
        _perAddress.Dispose();
        base.Dispose();
    }

    private sealed record Mail(string To, string Subject, string Body);
}
