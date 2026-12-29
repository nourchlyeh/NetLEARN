export const sources = {
  network: { title: "Cisco — Networking basics", url: "https://www.cisco.com/site/us/en/learn/topics/small-business/networking-basics.html" },
  lan: { title: "Cisco — Local-area networks", url: "https://www.cisco.com/site/us/en/learn/topics/networking/what-is-a-lan-local-area-network.html" },
  topology: { title: "IBM — Network topology", url: "https://www.ibm.com/think/topics/network-topology" },
  ethernet: { title: "Cisco — Ethernet", url: "https://www.cisco.com/c/en/us/tech/lan-switching/ethernet/index.html" },
  osi: { title: "IBM — OSI model", url: "https://www.ibm.com/fr-fr/think/topics/osi-model" },
  switch: { title: "Cisco — Ethernet switches", url: "https://www.cisco.com/site/us/en/learn/topics/networking/what-is-an-ethernet-switch.html" },
  mac: { title: "Cisco — MAC address tables", url: "https://www.cisco.com/c/en/us/td/docs/switches/datacenter/nexus3548/sw/layer_2_switching/60x/b_Cisco_N3548_Layer_2_Switching_Config_602_A1_1/b_Cisco_N3548_Layer_2_Switching_Config_602_A1_1_chapter_01001.html" },
  forwarding: { title: "Cisco — Store-and-forward vs cut-through", url: "https://www.cisco.com/c/en/us/support/docs/cloud-systems-management/application-policy-infrastructure-controller-apic/217991-troubleshoot-aci-intra-fabric-forwarding.html" },
  stp: { title: "Cisco — Layer 2 loop prevention", url: "https://www.cisco.com/c/en/us/td/docs/solutions/Enterprise/Data_Center/DC_Infra2_5/DCInfra_6.html" },
  vlan: { title: "Cisco — 802.1Q and inter-VLAN routing", url: "https://www.cisco.com/c/en/us/support/docs/lan-switching/inter-vlan-routing/14976-50.html" },
  rfc1122: { title: "RFC 1122 — Internet host communication layers", url: "https://www.rfc-editor.org/rfc/rfc1122.html" },
  rfc791: { title: "RFC 791 — IPv4", url: "https://www.rfc-editor.org/rfc/rfc791.html" },
  rfc8200: { title: "RFC 8200 — IPv6", url: "https://www.rfc-editor.org/rfc/rfc8200.html" },
  rfc4291: { title: "RFC 4291 — IPv6 addressing", url: "https://www.rfc-editor.org/rfc/rfc4291.html" },
  rfc4861: { title: "RFC 4861 — IPv6 Neighbor Discovery", url: "https://www.rfc-editor.org/rfc/rfc4861.html" },
  rfc4632: { title: "RFC 4632 — CIDR", url: "https://www.rfc-editor.org/rfc/rfc4632.html" },
  rfc3021: { title: "RFC 3021 — IPv4 point-to-point /31", url: "https://datatracker.ietf.org/doc/html/rfc3021" },
  rfc1812: { title: "RFC 1812 — IPv4 routers", url: "https://www.rfc-editor.org/rfc/rfc1812.html" },
  rfc9293: { title: "RFC 9293 — TCP", url: "https://www.rfc-editor.org/rfc/rfc9293.html" },
  rfc768: { title: "RFC 768 — UDP", url: "https://www.rfc-editor.org/rfc/rfc768.html" },
  rfc826: { title: "RFC 826 — ARP", url: "https://www.rfc-editor.org/rfc/rfc826.html" },
  rfc1034: { title: "RFC 1034 — DNS", url: "https://www.rfc-editor.org/rfc/rfc1034.html" },
  rfc2131: { title: "RFC 2131 — DHCP", url: "https://www.rfc-editor.org/rfc/rfc2131.html" },
  rfc792: { title: "RFC 792 — ICMP for IPv4", url: "https://www.rfc-editor.org/rfc/rfc792.html" },
  security: { title: "CISA — Network segmentation", url: "https://www.cisa.gov/sites/default/files/publications/layering-network-security-segmentation_infographic_508_0.pdf" }
} as const;
export type SourceId = keyof typeof sources;
export function isSourceId(value: string): value is SourceId { return Object.hasOwn(sources, value); }
