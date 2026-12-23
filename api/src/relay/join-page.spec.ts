import { joinPageHtml } from './join-page';
import { JOIN_MESSAGES } from './join-page-i18n';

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

  it('clears the rendered list when the socket reports deleted', () => {
    const html = joinPageHtml('tok-123');
    expect(html).toContain("if (next === 'deleted')");
    expect(html).toContain('list = null');
    expect(html).toContain('id="edit-form"');
    expect(html).toContain('grocery_type_code: document.getElementById(\'edit-type\').value || null');
  });

  it('lets the guest change the page language', () => {
    const html = joinPageHtml('tok-123');
    expect(html).toContain('id="language-open"');
    expect(html).toContain('id="language-sheet"');
    expect(html).toContain('class="lang-option"');
    expect(html).toContain('data-locale="pt"');
    expect(html).toContain('Português');
    expect(html).toContain('Español');
    expect(html).toContain('Lista compartilhada');
    expect(html).toContain('Lista compartida');
    expect(html).toContain('baiol.language.v1');
    expect(html).not.toContain('<select id="language">');
  });
});

describe('join page catalogs', () => {
  it('keeps Portuguese and Spanish keys aligned with English', () => {
    const keys = Object.keys(JOIN_MESSAGES.en).sort();
    expect(Object.keys(JOIN_MESSAGES.pt).sort()).toEqual(keys);
    expect(Object.keys(JOIN_MESSAGES.es).sort()).toEqual(keys);
  });
});
