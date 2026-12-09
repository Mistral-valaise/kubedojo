### Removed

- The deprecated one-shot tutor endpoint `POST /api/sessions/{id}/questions/{q}/tutor`,
  the `tutor` field of `GET /api/config`, the `KUBEDOJO_TUTOR_MODEL` environment variable
  fallback, and the deprecated Helm values `tutor.existingSecret` and `tutor.model`
  (replaced by `/assistant`, `config.assistant`, `KUBEDOJO_AI_MODEL`, and `assistant.*`
  in 0.5.0).
