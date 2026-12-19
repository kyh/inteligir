import { appearanceTokens } from "./appearance-options.ts";
import { devicePrefs } from "./prefs.ts";

export const followDevicePrefs = (root: HTMLElement) => {
  const apply = () => {
    const { appearance, spellcheck } = devicePrefs.getState();

    for (const { token, css } of appearanceTokens(appearance)) {
      if (css === null) {
        root.style.removeProperty(token);
      } else {
        root.style.setProperty(token, css);
      }
    }

    root.spellcheck = spellcheck;
  };

  apply();

  return devicePrefs.subscribe(apply);
};
