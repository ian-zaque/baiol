import { joinPageHtml } from './join-page';

describe('joinPageHtml', () => {
  it('embeds the share token for the guest page script', () => {
    const html = joinPageHtml('tok-123');
    expect(html).toContain('Baiol list');
    expect(html).toContain('const token = "tok-123"');
    expect(html).toContain('/socket.io/socket.io.js');
  });

  it('escapes tokens that could break out of the script', () => {
    const html = joinPageHtml('</script><script>alert(1)');
    expect(html).not.toContain('</script><script>alert(1)');
    expect(html).toContain('\\u003c/script>');
  });
});
