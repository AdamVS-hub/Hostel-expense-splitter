# Working on the hostel expense splitter

## Protect secrets

- Before any implementation work, add `.env` and `.env.*` to the root `.gitignore`. Put `!.env.example` last so placeholder examples can be tracked.
- Never open, print, search or edit `.env` or `.env.*` files. The only exception is `.env.example`, which contains placeholder values only. Exclude protected files from workspace searches.
- Never hardcode or log secrets, passwords or tokens. Keep credentials, cookies and invitation links out of logs and examples.

## Work one step at a time

1. Follow `PLAN.md` in order. Do one step at a time, including its checks. Ask before installing a new package, deleting files or committing. Wait for permission before taking that action.
2. After each step, list the files changed and explain what the important code does. Trace one request from the browser through the server and database and back, where applicable. For setup steps, explain what happens when the relevant command runs.
3. Give me exact test instructions, the expected result and what you verified. Mention anything you could not test.
4. Stop and wait for my approval. Leave the checkbox empty until I approve. After approval, update `PLAN.md` to mark that step complete before moving on. If I request changes, stay on the same step.

## Teach as you go

Use simple language. I am new to JSON Web Tokens (JWTs). When working on authentication, explain who creates the token, how the browser sends it, what the server checks and when the token expires. Use placeholders in examples.
