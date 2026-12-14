using DungHub.Business.Common;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace DungHub.Data.External;

public sealed class EmailOptions
{
    public const string Section = "Email";

    public string Host { get; set; } = "smtp.gmail.com";
    public int Port { get; set; } = 587;
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
}

public sealed class SmtpEmailSender(IOptions<EmailOptions> options) : IEmailSender
{
    private readonly EmailOptions _options = options.Value;

    public bool IsConfigured => _options.Username.Length > 0 && _options.Password.Length > 0;

    public async Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        using var message = new MimeMessage();
        message.From.Add(new MailboxAddress("DungHub", _options.Username));
        message.To.Add(MailboxAddress.Parse(to));
        message.Subject = subject;
        message.Body = new TextPart("plain") { Text = body };

        using var client = new SmtpClient();
        await client.ConnectAsync(_options.Host, _options.Port, SecureSocketOptions.StartTls, ct);
        await client.AuthenticateAsync(_options.Username, _options.Password, ct);
        await client.SendAsync(new MailKit.SendRequest(message), ct);
        await client.DisconnectAsync(quit: true, ct);
    }
}
