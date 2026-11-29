export const COMMAND_CLIENT_ID = "inteligir-command";

export const COMMAND_DEVICE_PATH = "/connect/device";

export const typedCode = (typed: string) => typed.toUpperCase().replaceAll(/[^A-Z0-9]/gu, "");

export const shownCode = (code: string) => {
  const typed = typedCode(code);

  return typed.length === 8 ? `${typed.slice(0, 4)}-${typed.slice(4)}` : typed;
};
