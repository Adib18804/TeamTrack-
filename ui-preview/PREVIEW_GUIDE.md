# TeamTrack UI preview

This standalone preview demonstrates a responsive dashboard, workspace navigation, local tasks and projects, chat, search, theme switching, CSV export, print/PDF, and local JSON backup.

## Run

    npm ci
    npm run dev

Use npm run typecheck and npm run build to verify the preview.

## Check

Create and complete a task, create a project, search for it, send a local chat message, reload, and switch themes. Check navigation at a narrow viewport. Print / PDF uses the browser print dialog.

## Scope

Data is stored in the browser. This preview has no Firebase connection, authentication, multi-user synchronization, or production account management. It does not change the main TeamTrack application. The Backup action exports only preview data.
