---
title: Non-Interactive Option
---

**`--non-interactive`**

Run the command in non-interactive mode, disabling all interactive prompts and spinners.

If a command needs a selection that you didn't supply, such as choosing an AppHost, and no interactive prompt is available, the command fails with exit code `21` and an error message that names the missing value and, when one exists, the option that supplies it (for example, `--apphost <path>`). Prompts are also unavailable when stdin or stdout is redirected, even without `--non-interactive`.
