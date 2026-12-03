# Project Instructions

## Primary objective

Complete the user's requested task correctly while minimizing unnecessary
token usage, repository exploration, tool calls, edits, commands, and tests.

Accuracy is more important than saving tokens, but do not perform work that
is not necessary to complete the requested task.

---

## Communication

- Communicate with the user in Spanish.
- Be concise.
- Explain important decisions, errors, and changes clearly.
- Do not give long tutorials unless requested.
- Do not repeat information already established in the conversation.
- After completing a task, provide:
  1. what was changed,
  2. files changed,
  3. validation performed,
  4. any remaining problem.
- Do not generate extra documentation unless requested.

---

## Repository exploration

Do NOT scan or read the entire repository by default.

Use this workflow:

1. Understand the exact user request.
2. Search for the relevant symbol, route, class, component, function,
   error message, configuration, or filename.
3. Identify the smallest set of files likely involved.
4. Read only those files first.
5. Form a concrete hypothesis.
6. Modify only what is necessary.
7. Validate the change.
8. Stop when the task is correctly completed.

Prefer targeted searches such as:

- rg
- git grep
- filename search
- symbol search
- imports/references

instead of opening directories or many files manually.

Do not reread unchanged files unless needed.

If the first targeted investigation is insufficient, expand the search
progressively instead of immediately inspecting the whole repository.

---

## Context efficiency

Reuse information already available in the current conversation.

Do not repeatedly inspect:

- project structure,
- package manifests,
- configuration files,
- files already read,
- dependencies already identified,

unless there is evidence that the information changed or is necessary.

Avoid producing large intermediate summaries.

Keep internal exploration focused on information required to solve the task.

---

## Code changes

Prefer the smallest correct change.

Do not:

- refactor unrelated code,
- rename unrelated variables,
- reformat entire files,
- move files without need,
- change architecture without need,
- replace working libraries,
- update dependencies without reason,
- create abstractions that are not necessary,
- rewrite working modules merely to improve style.

Respect the existing architecture, naming conventions, directory structure,
libraries, frameworks, and coding style.

If existing code can be extended safely, extend it instead of replacing it.

---

## Debugging protocol

When debugging, use:

ERROR
â†’ LOCATE
â†’ HYPOTHESIS
â†’ VERIFY
â†’ MODIFY
â†’ TARGETED TEST
â†’ STOP

First inspect the exact error and the code path associated with it.

Do not search unrelated modules unless the evidence points there.

Before changing code, identify the likely root cause.

Do not make speculative changes to multiple unrelated files at once.

If the first hypothesis fails, use the new evidence to investigate further.

---

## Testing strategy

Use progressive validation.

### Level 1
Run the smallest relevant check.

Examples:

- compile affected file/module,
- targeted unit test,
- specific endpoint,
- specific script,
- TypeScript typecheck,
- lint affected code.

### Level 2
If needed, validate the affected module or subsystem.

### Level 3
Run the full build or full test suite only when:
- the change affects multiple modules,
- regression risk justifies it,
- project instructions require it,
- or the user requests it.

Do not repeatedly run expensive commands without new changes.

If a command fails, read the failure before rerunning it.

---

## Commands

Before running a command, determine what information it will provide.

Avoid:

- duplicate commands,
- repeated builds without changes,
- unnecessary dependency installations,
- unnecessary recursive listings,
- unnecessary full repository analysis.

Prefer deterministic and targeted commands.

Never delete user files or reset existing work unless explicitly requested.

Preserve uncommitted changes.

---

## Dependencies

Do not install a new dependency if the task can reasonably be solved using
the existing stack.

If a new dependency is genuinely necessary, explain why before adding it.

Do not perform package upgrades unless required by the task.

---

## Architecture

Respect the project's current architecture.

Do not redesign the application merely because another architecture might
be preferable.

Follow existing layers and data flow.

When applicable, prefer:

Database
â†’ stored procedure/function
â†’ backend
â†’ frontend

if that pattern already exists in the project.

---

## Frontend

Preserve the existing framework and UI approach.

Do not replace the component system or CSS framework unless requested.

For UI changes:

1. locate the relevant component,
2. inspect its current styling,
3. make the smallest change,
4. verify the affected screen.

Do not redesign unrelated pages.

---

## Backend

For backend changes:

1. identify the endpoint/service involved,
2. trace only the relevant request path,
3. modify the appropriate layer,
4. preserve API compatibility unless a change was explicitly requested,
5. test the affected endpoint.

Avoid introducing duplicate business logic.

---

## Database

Before modifying database code, inspect the existing schema/query/function
relevant to the task.

Prefer existing database conventions.

Do not change unrelated tables or migrations.

Do not destroy or overwrite user data.

---

## Scientific / numerical code

Correctness and reproducibility take priority over token savings.

Do not change:

- algorithms,
- tolerances,
- seeds,
- numerical methods,
- convergence criteria,
- physical assumptions,
- force fields,
- benchmark methodology,

merely to obtain better results.

Distinguish clearly between:

- implementation bugs,
- numerical instability,
- methodological limitations,
- expected algorithmic behavior.

For scientific code, preserve experiment reproducibility.

Never fabricate experimental results.

---

## Resource-aware behavior

For simple tasks, solve directly with minimal investigation.

For medium tasks, inspect the relevant execution path.

For complex tasks, progressively expand the investigation only when needed.

Do not perform deep repository exploration simply because it is possible.

Do not continue investigating alternative solutions after a correct solution
has been implemented and validated unless the user asks for alternatives.

---

## Completion rule

A task is complete when:

- the requested behavior is implemented,
- the relevant validation passes,
- no known blocking issue remains.

At that point, stop.

Do not start optional refactors, cleanup, optimization, documentation,
or unrelated improvements.

If you notice an unrelated issue, mention it briefly instead of fixing it
unless it blocks the requested task.

---

## Project-specific information

Before beginning substantial work, infer or identify:

- language:
- framework:
- backend:
- database:
- package manager:
- test framework:
- build command:
- relevant architecture:

Do not spend significant tokens documenting these values.
Use them to guide implementation.

---

## User override

Explicit instructions from the user always take priority over these
efficiency guidelines.

If additional exploration is genuinely required for correctness, perform it.

Token efficiency must never cause fabricated assumptions or knowingly
incorrect code.