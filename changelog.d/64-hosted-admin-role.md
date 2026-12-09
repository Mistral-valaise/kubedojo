### Added

- Hosted administrator role (`--admin-users`, `--admin-group-header`, `--admin-group`, and Helm
  `admin.*` values) unlocking runtime AI settings (with strictly write-only API keys), active
  session inspection/termination (`GET /api/admin/sessions`, `DELETE /api/admin/sessions/{id}`),
  and question ratings overview (`GET /api/admin/ratings`) in the Settings UI (#64).
