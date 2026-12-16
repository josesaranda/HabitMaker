# Desktop releases

The desktop release workflow builds a universal macOS bundle and native Linux
and Windows bundles. It requires the expected bundle formats for each platform
before publishing, so a partially produced release fails instead of silently
uploading whatever happened to build.

## Code signing and notarization

Current desktop assets are unsigned:

- **macOS:** the universal `.dmg` is not signed or notarized. macOS may warn
  users that the app is from an unidentified developer.
- **Windows:** the `.msi` and NSIS `.exe` are not Authenticode-signed and may
  receive SmartScreen warnings.
- **Linux:** the AppImage, `.deb`, and `.rpm` are not signed with a repository
  package-signing key.

The repository does not currently have Apple Developer ID/notarization
credentials or a Windows code-signing certificate configured as CI secrets.
The release workflow therefore does not attempt signing with unavailable
credentials or imply that the assets are signed. Before promising signed
releases, maintainers should provision and rotate the platform credentials,
then make signing/notarization a required release step and document signature
verification. Linux package signing should be added alongside a published key
and verification instructions.

See `.github/workflows/desktop-release.yml` for the required asset formats.
