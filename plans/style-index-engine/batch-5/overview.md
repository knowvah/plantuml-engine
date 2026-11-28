# Batch 5: `Stereogroup` in core, activity wired to it

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T17](T17-stereogroup-core.md) | Port `stereo/Stereogroup.java` and `Colors.applyStyle` into core | typescript-pro | `src/core/stereo/Stereogroup.ts`, `src/core/abel/Colors.ts`, `StereotypePattern.ts`, tests | T16 | [x] |
| [T18](T18-activity-stereogroup.md) | Activity's commands and ftiles read `Stereogroup` as upstream does (#221, #245) | typescript-pro | `src/diagrams/activity/**` (stereogroup readers), `tests/fixtures/stereogroup/*`, gate | T17 | [x] |

State's use of `Stereogroup` (`CommandCreateState.java:230`, `CommandCreatePackageState.java`; #243) is step 2 (D6).

## Batch close

Task contract "Batch close", with the survey. Regenerate `cuca-fork-pin.json` if T17 exposed forks.
