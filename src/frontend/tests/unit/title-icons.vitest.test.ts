import { describe, expect, test } from 'vitest';
import { isAspireCliCommand, resolveIcon } from '../../src/expressive-code-plugins/title-icons.mjs';

describe('resolveIcon title matching', () => {
  test.each(['Aspire CLI', 'Aspire CLI - Empty deployment output', 'Aspire CLI — Output', 'aspire cli: run'])(
    'uses the Aspire logo for %j',
    (title) => {
      expect(resolveIcon({ props: { title }, code: 'output', language: 'text' })).toBe('i-aspire:logo');
    }
  );

  test.each(['Aspire CLIs', 'Install Aspire CLI', 'Terminal', 'constructor', '__proto__'])('falls through for %j', (title) => {
    expect(resolveIcon({ props: { title }, code: 'output', language: 'text' })).toBeUndefined();
  });
});

describe('isAspireCliCommand', () => {
  test.each([
    ['aspire new aspire-ts-starter -n aspire-app', 'bash'],
    ['# Create the app\n\naspire run', 'bash'],
    ['\r\n  # comment\r\n\r\naspire run\r\n', 'bash'],
    ['REM setup\naspire run', 'cmd'],
    ['$ aspire doctor', 'sh'],
    ['PS C:\\app> aspire start', 'powershell'],
    ['aspire', 'pwsh'],
  ])('matches %j (%s)', (code, language) => {
    expect(isAspireCliCommand(code, language)).toBe(true);
  });

  test.each([
    ['curl -sSL https://aspire.dev/install.sh | bash\naspire --version', 'bash'],
    ['aspire-dashboard --help', 'bash'],
    ['dotnet new aspire', 'bash'],
    ['REMOVE\naspire run', 'cmd'],
    ['aspire run', 'csharp'],
  ])('does not match %j (%s)', (code, language) => {
    expect(isAspireCliCommand(code, language)).toBe(false);
  });

  test('stays linear on long runs of CRLF comment lines', () => {
    const code = `#${'\r\n#'.repeat(50_000)}\r\nx`;
    const start = performance.now();
    expect(isAspireCliCommand(code, 'bash')).toBe(false);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
