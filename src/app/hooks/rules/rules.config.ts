export const enabledRules = {
  // Global anti-cheat threshold before forced submit.
  maxViolations: 25,

  tabSwitch: false,
  rightClick: false,
  devTools: false,
  clipboard: false,
  keyboardShortcuts: false,
  disableTextSelection: true,
  enforceFullScreen: true,
  detectFocusLoss: false,
  enforceDesktopOnly: true,
  resizeAllowed: false,

  // Proctoring flags:
  // `proctoring`: camera-frame proctoring on/off.
  // `audioProctoring`: audio anomaly proctoring on/off.
  // If enabled, permissions are required; service unavailability stays degraded-only (no auto-fail).
  proctoring: true,
  audioProctoring: true,

  violationDedupeMs: 1500,
  proctoringViolationCooldownMs: 4000,
};
