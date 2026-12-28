# Security Policy

## Supported Versions

Pinta follows Semantic Versioning. Security fixes are released on the latest `1.x` minor line.

| Version | Supported |
| :--- | :---: |
| `1.x` | Yes |
| `< 1.0.0` | No |

## Reporting a Vulnerability

Please do not open a public issue for a security bug.

1. Use GitHub Security Advisories at `https://github.com/hadrianpaulo/pinta/security/advisories/new`.
2. Include reproduction steps, affected component names, and expected impact.
3. We acknowledge reports within 72 hours and publish a patched release with credit unless you prefer anonymity.

## Security Design Notes

- Pinta has zero runtime dependencies and makes zero external network requests.
- Components set user text with `textContent` rather than raw HTML interpolation.
- Published npm releases use GitHub Actions OIDC provenance via `.github/workflows/release.yml`.
