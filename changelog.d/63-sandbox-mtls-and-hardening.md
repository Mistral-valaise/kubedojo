### Security

- Secured hosted Kubernetes sandbox Docker daemons with per-session ephemeral mTLS on TCP 2376,
  extended sandbox NetworkPolicies to cover IPv6 private/link-local/loopback ranges, added a
  NetworkPolicy for the bundled LGTM stack, and hardened the registry cache container with a
  read-only root filesystem (#63, #16).
