---
title: Non-Interactive Option
---

**`--non-interactive`**

Run the command in non-interactive mode, disabling all interactive prompts and spinners.

If a command needs a selection that you didn't supply and can't display a prompt, it reports an error. For example, `aspire describe` exits with code `21` when it can't prompt you to choose among multiple running AppHosts. Pass `--apphost <path>` to select one explicitly. Exit codes vary by command. Prompts are unavailable when you use `--non-interactive` or redirect stdin or stdout.
