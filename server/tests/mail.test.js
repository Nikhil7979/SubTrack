process.env.NODE_ENV = 'test';
const { sendMail, parseFrom, toHtml, getLastMessage } = require('../src/services/mailer');

afterEach(() => { delete process.env.BREVO_API_KEY; delete process.env.MAIL_FROM; });

describe('Mailer', () => {
  test('parses "Name <address>" and a bare address', () => {
    expect(parseFrom('SubTrack <a@b.com>')).toEqual({ name: 'SubTrack', email: 'a@b.com' });
    expect(parseFrom('a@b.com')).toEqual({ name: 'SubTrack', email: 'a@b.com' });
  });

  test('turns web addresses into links and escapes HTML', () => {
    const html = toHtml('Go to http://x.test/?r=1\n<b>');
    expect(html).toContain('<a href="http://x.test/?r=1">http://x.test/?r=1</a>');
    expect(html).toContain('&lt;b&gt;');
    expect(html).toContain('<br>');
  });

  test('sends through the Brevo API over HTTPS when BREVO_API_KEY is set', async () => {
    process.env.BREVO_API_KEY = 'key-123';
    process.env.MAIL_FROM = 'SubTrack <sender@example.com>';
    global.fetch = jest.fn(async () => ({ ok: true, text: async () => '' }));
    const ok = await sendMail({ to: 'user@example.com', subject: 'Hi', text: 'Hello http://x.test' });
    expect(ok).toBe(true);
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(opts.headers['api-key']).toBe('key-123');
    const body = JSON.parse(opts.body);
    expect(body.sender).toEqual({ name: 'SubTrack', email: 'sender@example.com' });
    expect(body.to).toEqual([{ email: 'user@example.com' }]);
    expect(getLastMessage().to).toBe('user@example.com');
  });

  test('returns false and does not throw when the API refuses', async () => {
    process.env.BREVO_API_KEY = 'bad';
    global.fetch = jest.fn(async () => ({ ok: false, status: 401, text: async () => 'unauthorized' }));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(await sendMail({ to: 'u@example.com', subject: 's', text: 't' })).toBe(false);
    spy.mockRestore();
  });
});
