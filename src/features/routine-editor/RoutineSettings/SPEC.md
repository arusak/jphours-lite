---
id: routine-settings
type: submodule-design
status: draft
title: Routine settings disclosure
---

## Responsibility

Present Routine-wide Quick Rest, Warning cue, and Metronome sound settings without displacing the brief when controls are expanded. The brief remains the sole disclosure toggle, shows current values, and rotates its chevron to indicate expansion. The expanded panel has no background fill or separate collapse row; the sound row retains its navigation chevron because it opens the shared sound sheet. Descriptions stay on one line.

The border fades in as the panel grows before controls fade in. Closing fades controls out before shrinking the panel and fading the border. Reduced-motion users get immediate state changes. This staging avoids controls appearing to stretch during expansion.

## Boundary

The component owns disclosure and sound-picker visibility, not Routine persistence or setting validation. Setting mutations go through callbacks; the shared sound sheet owns sound selection. Closed controls are inert and hidden from accessibility navigation while the brief remains available. Toggling retains focus on the brief instead of moving it into content that may disappear.
