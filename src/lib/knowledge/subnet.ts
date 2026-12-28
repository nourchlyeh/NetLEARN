export type IPv4Subnet = {
  input: string; prefix: number; mask: string; first: string; last: string; size: number;
  kind: "ordinary" | "point-to-point-only" | "host-route";
  usableCount: number; firstHost: string; lastHost: string; broadcast: string | null;
};
const dotted = (value: number) => [24,16,8,0].map(shift => Math.floor(value / 2 ** shift) % 256).join(".");
export function calculateIPv4Subnet(cidr: string): IPv4Subnet | null {
  const match = /^((?:\d{1,3}\.){3}\d{1,3})\s*\/\s*(\d{1,2})$/.exec(cidr.trim());
  if (!match) return null;
  const parts = match[1].split(".");
  if (parts.some(p => Number(p) > 255 || (p.length > 1 && p.startsWith("0")))) return null;
  const prefix = Number(match[2]);
  if (prefix > 32) return null;
  const value = parts.reduce((n, p) => n * 256 + Number(p), 0);
  const size = 2 ** (32 - prefix), first = Math.floor(value / size) * size, last = first + size - 1;
  const kind = prefix === 32 ? "host-route" : prefix === 31 ? "point-to-point-only" : "ordinary";
  return {
    input: match[1] + "/" + prefix, prefix, mask: dotted(2 ** 32 - size), first: dotted(first), last: dotted(last), size, kind,
    usableCount: kind === "ordinary" ? size - 2 : size,
    firstHost: dotted(kind === "ordinary" ? first + 1 : first), lastHost: dotted(kind === "ordinary" ? last - 1 : last),
    broadcast: kind === "ordinary" ? dotted(last) : null
  };
}

export function findIPv4Subnets(text: string): IPv4Subnet[] {
  const values: IPv4Subnet[] = [];
  for (const match of text.matchAll(/(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}\s*\/\s*\d{1,2}(?![\p{L}\p{N}])/gu)) {
    const result = calculateIPv4Subnet(match[0]);
    if (result && !values.some(item => item.input === result.input)) values.push(result);
    if (values.length === 2) break;
  }
  return values;
}
export function formatSubnetCalculations(text: string): string {
  const results = findIPv4Subnets(text);
  if (!results.length) return "";
  return "\n\nDETERMINISTIC IPv4 PREFIX ARITHMETIC (not a network scan; teach the calculation):\n" + results.map(s => {
    const base = s.input + ": mask " + s.mask + ", prefix first " + s.first + ", last " + s.last + ", total " + s.size;
    if (s.kind === "host-route") return base + "; /32 identifies one address, not a normal broadcast subnet.";
    if (s.kind === "point-to-point-only") return base + "; under RFC 3021 on a point-to-point link both addresses are usable, no directed broadcast.";
    return base + "; broadcast " + s.broadcast + ", conventional host range " + s.firstHost + "–" + s.lastHost + ", conventional host count " + s.usableCount + " (not a count of globally assignable addresses).";
  }).join("\n");
}
