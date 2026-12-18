# Collaboration feature status

## Added or updated

- **My work** lists assigned tasks across the current user's teams, with open and completed views.
- **Team switcher** includes a team name filter.
- **Chat** groups channels by type, offers a mobile channel picker, thread views, pinned-message browsing, reactions, file-link sharing, and member-name suggestions while composing. The history view initially displays 50 messages and can reveal earlier messages.
- **Workspace search** finds navigation pages, task titles, project names and message text in the selected team.
- **Notification inbox** provides all/unread views and a mark-all-read action.
- **Calendar** displays task deadlines, project end dates and contest starts, with month navigation.
- **Activity** shows recently updated tasks, projects and daily logs.
- **Analytics** shows workspace totals, a seven-day summary and completed tasks by update date.

## Scope and remaining work

The app still models teams as its main workspace. Separate nested workspaces, workspace templates, polls, voice rooms and external integrations are not implemented here. Message history is displayed in batches locally after loading; server-side message pagination is still needed for large histories. File sharing currently inserts a link. Mention suggestions insert text and do not establish mention notifications.

The requested team creation, invitation, approval, leader/co-leader privileges and platform-wide administration changes were not implemented. The activity view summarizes current records and is not a complete audit log. The knowledge base remains a placeholder.

## Verification

Run `npm run typecheck`, `npm run lint` and `npm run build`. Check team switching, search, message threads, the notification inbox and the calendar with representative workspace data before release.
