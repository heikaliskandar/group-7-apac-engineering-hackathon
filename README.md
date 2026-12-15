# Group 7 – APAC Engineering Hackathon

## Team workflow (avoid merge conflicts)

1. **Never push directly to `main`.** Each person works on their own branch.
2. Start your work:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b <your-name>        # first time only
   ```
3. Before you push, sync with main:
   ```bash
   git pull origin main               # resolve any conflicts locally
   git push origin <your-name>
   ```
4. Open a Pull Request into `main`. The **PR Conflict Check** must pass before merging.
5. Pull `main` often. Small, frequent PRs = fewer conflicts.
6. Split work by file/folder where possible so two people don't edit the same lines.
