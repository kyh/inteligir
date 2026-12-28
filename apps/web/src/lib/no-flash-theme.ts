/** Dark before the first paint where the device is, which the page's own script comes too late for. */
export const noFlashThemeScript = `document.documentElement.classList.toggle("dark",matchMedia("(prefers-color-scheme: dark)").matches);`;
