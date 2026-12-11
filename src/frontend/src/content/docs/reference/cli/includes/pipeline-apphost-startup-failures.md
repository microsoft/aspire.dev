---
title: Pipeline AppHost startup failures
---

If the AppHost fails during startup, before it connects to the CLI, the command shows the captured build or AppHost output followed by a single error that names the step that failed. The command exits with exit code `6`.

| Failure | Error shown |
| --- | --- |
| Build or preparation fails | `The AppHost could not be built. Review the build output for details.` |
| Dependency install or restore fails | `The AppHost dependencies could not be installed. Review the output and the CLI log for details.` |
| AppHost exits before connecting | `The AppHost exited with code <exit code> before the CLI could connect to it. Review the AppHost output for details.` |
| AppHost is running but never connects in time | `Timed out waiting for the AppHost to connect to the CLI. Review the AppHost output and the CLI log for details.` |
