# Phase 3 — Interactive lab
The offline `/labs` route contains seven deterministic simulations. No model, provider,
real network traffic, or credentials are used. A validated catalog maps concepts to labs.
Students can change parameters, step forwards/backwards, jump directly to an event,
restart, or play the discrete steps automatically; each event has French/Darija explanation.

- Hub/switch: educational shared-medium repetition versus Ethernet forwarding.
- MAC learning: source learning, destination lookup, unknown unicast flooding, same-port filtering, and a reply.
- VLAN: access ports only, same-VLAN eligible-port filtering, no router or trunk configured.
- Topologies: physical graph connectivity for star, hierarchical star, mesh, ring and shared bus, not a simulation of actual STP, switch forwarding or convergence.
- OSI: reference model with example TCP/IP/Ethernet encapsulation and reverse sequence. Layers 5–7 do not imply separate headers.
- TCP: basic active/passive handshake after each depicted arrival; illustrative initial sequence numbers, modulo-32-bit ACK arithmetic; no retransmission, sockets, congestion or timing model.
- Cut-through / store-and-forward: idealized reception timeline, valid/invalid FCS and potential late detection. Hardware behavior and precise latency vary.

The switching model supports valid unicast sources, unicast destinations and broadcast, one
access VLAN per enabled port, no aging timer, spanning tree, multicast snooping, trunks or ACLs.
Arrows show the depicted active link direction, not simultaneous clock-accurate packet events.
Reference notes are in the existing knowledge catalog; diagrams are original educational schematics.
Tests cover known/unknown/broadcast, VLAN boundaries, state transitions, alternate physical paths,
sequence arithmetic and layout bounds for all default scenarios, plus desktop/mobile workflows.
