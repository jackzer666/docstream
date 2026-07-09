# Codex Project Rules

## Scope

- Apply these rules to all changes in this repository unless a narrower rule says otherwise.
- Follow the existing project style when a rule is not relevant to this Node/TypeScript CLI project.

## Review Checklist

When reviewing or preparing changes, check:

- Comments use `//` where valid, with one space after `//`.
- Comments are on their own line above the relevant code.
- No inline or end-of-line comments.
- No unused imports.
- No duplicate imports.
- Exports are placed at the file bottom.
- No inline exports such as `export const`.
- Avoid magic numbers and magic strings when values are repeated, shared across modules, or carry domain meaning.
- Use `===` and `!==`; do not use `==` or `!=`.

## Comments

- Place comments on their own line above the code they explain.
- Use `//` by default. Use `/* */` or `<!-- -->` only where `//` is invalid.
- Add one space after `//`.
- For multi-line blocks, place the comment immediately above the block with no blank line.
- `/** */` is allowed for API docs and complex exported functions.
- Do not use emoji.
- Write comments in clear, concise Chinese when adding Chinese comments.
- Add a single-line comment above every new function to briefly describe its purpose.
- Add a single-line comment above complex logic blocks and variables that require special explanation.

## Imports And Exports

- Remove unused imports.
- Do not duplicate imports.
- Place all `export` statements at the bottom of the file.
- Do not use inline exports. Define first, then export at the bottom.

## Functions And Async Flow

- Prefer arrow functions: `const functionName = (...) => {}`.
- Use the `function` keyword only for constructors, dynamic `this`, or generators.
- Function names must describe the action, such as `removeUser` or `fetchData`.
- Only use `async` when the function contains `await` or explicitly returns a Promise.
- Prefer `async`/`await` over `.then().catch()` for readability.

## Equality And Optional Chaining

- Always use `===` and `!==` in new code.
- Do not automatically convert legacy `==` or `!=`; only update them when refactoring the surrounding logic.
- Use `?.` for deeply nested property access.
- If `a?.b` has already been checked in an `if`, use `a.b` directly inside that block.

## Constants And Defaults

- Compare against named constants instead of magic values when values are repeated, shared across modules, or carry domain meaning.
- If a default is set during destructuring, such as `{ items = [] }`, do not apply another fallback like `items || []` later.
- Destructure objects when they have more than three properties or are referenced multiple times.

## JSON And API Data

- Wrap `JSON.parse()` in `try...catch`.
- Consider a reusable `safeJsonParse(value, defaultValue)` helper when JSON parsing is repeated.
- Always provide `[]` as the fallback for API response array fields.

## Legacy Code

- Ask the user before deleting commented-out code.
- If commented-out code must stay, add a versioned cleanup note such as `// TODO: cleanup in v1.2`.
