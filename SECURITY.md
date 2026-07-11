# Security policy

## Reporting a vulnerability

Please report suspected vulnerabilities through GitHub's
[private vulnerability reporting](https://github.com/sathwik-mamidi/voice-chat-widget/security/advisories/new)
instead of a public issue. Include reproduction steps and the expected impact.
Use synthetic conversations and audio, and never attach a live API key.

Security fixes are applied to the latest code on the default branch.

## Security boundaries

The example server receives conversation history and optional voice recordings.
Before public deployment, configure a narrow CORS origin, terminate TLS at a
trusted proxy, set appropriate retention limits, and add application-specific
authentication and abuse controls. The included local fallback is for
development and is not an authorization boundary.
