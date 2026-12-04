# Contributing to Asset Crop Manager

Thanks for helping. All kinds of contributions are welcome: bug reports, new presets, fixes and features.

## Reporting a bug or asking for a feature

Open an issue and include what you did, what you expected and what happened. A screenshot helps a lot.

## Adding or updating a preset

Platform sizes and safe areas change often, so preset updates are the easiest and most useful contribution.

1. Edit `presets.ts`.
2. Add or change the entry with `name`, `width`, `height` and `safeArea` (top, right, bottom, left).
3. In the pull request, link the official platform documentation you used as the source.

## Code changes

1. Fork the repository and create a branch from `main`.
2. Run `npm install` and `npm run dev` to test locally.
3. Make sure `npm run build` completes without errors.
4. Open a pull request describing what changed and why.

Keep pull requests small and focused on one change.

## License

By contributing, you agree that your contributions are released under the [MIT License](LICENSE).
