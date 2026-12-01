import { describe, expect, test } from 'vitest';
import { isAspireCliCommand } from '../../src/expressive-code-plugins/title-icons.mjs';

describe('isAspireCliCommand', () => {
  test.each([
    ['aspire new aspire-ts-starter -n aspire-app', 'bash'],
    ['# Create the app\n\naspire run', 'bash'],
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
    ['aspire run', 'csharp'],
  ])('does not match %j (%s)', (code, language) => {
    expect(isAspireCliCommand(code, language)).toBe(false);
  });
});
