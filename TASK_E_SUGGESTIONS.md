# Task E: UI improvement suggestions

These are recommendations only; none have been applied.

1. **Make empty states consistent.** Use the same concise pattern across tasks, projects, chat, and resources: explain what belongs here and show the existing create action to users who have permission.
2. **Keep async feedback close to the action.** Use the current toast and disabled-button patterns for save, upload, and invite operations, and preserve clear inline errors when an operation fails.
3. **Check keyboard focus on dialogs and menus.** Confirm that focus is visible, returns to the trigger after closing, and that destructive actions remain clearly labeled.
4. **Use loading skeletons for initial data loads.** Keep the existing layout dimensions while data arrives to reduce content shift; use the existing Skeleton component.
5. **Respect reduced motion.** Ensure nonessential transitions follow `prefers-reduced-motion` while retaining the current visual style.

These suggestions retain the current colors, typography, page structure, and component system.
