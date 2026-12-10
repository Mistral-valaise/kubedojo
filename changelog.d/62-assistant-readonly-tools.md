### Added

- Allowlisted read-only diagnostic tool use for the AI assistant (`kubectl_get`,
  `kubectl_describe`, `kubectl_logs`, `read_file`, `list_dir`) with strict parameter validation,
  secret/credential path blocking, output redaction and 8 KiB capping, 5 s per-tool timeouts,
  a hard 4-call per-turn budget, OpenTelemetry `execute_tool` spans, and live tool-activity
  chips in the UI (#62).
