const PRIVATE_SUFFIXES = [
  "localhost",
  "local",
  "home.arpa",
  "internal",
  "lan",
  "home",
  "corp",
  "intranet",
  "localdomain",
];

/** A name kept for a machine's own network, which the cloud never asks. */
export const isPrivateName = (host: string) => {
  const name = host.toLowerCase().replace(/\.$/u, "");

  return !name.includes(".") || PRIVATE_SUFFIXES.some((suffix) => name.endsWith(`.${suffix}`));
};

const IPV4 = /^\d+\.\d+\.\d+\.\d+$/u;

/** As `URL` spells a host: any way of writing IPv4 in numbers is four of them by then. */
export const isAddressLiteral = (host: string) =>
  IPV4.test(host.replace(/\.$/u, "")) || host.startsWith("[");
