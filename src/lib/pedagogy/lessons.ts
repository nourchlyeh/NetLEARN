import type { PreviewLesson } from "../../types/tutor";

export const lessons: PreviewLesson[] = [
  {
    id: "osi",
    title: "Modèle OSI",
    prompt: "Explique-moi le modèle OSI",
    explanation: {
      fr: "Le modèle OSI découpe la communication réseau en sept couches. Chaque couche a un rôle précis, de la transmission du signal jusqu’aux services utilisés par les applications.",
      darija: "Tkhayel réseau b7al wa7d l'équipe fiha 7 dyal l-marahil. Kol couche 3andha rôle dyalha bach les données ywslou mn appareil l appareil."
    },
    definition: "Le modèle OSI est un modèle de référence à sept couches : physique, liaison de données, réseau, transport, session, présentation et application.",
    example: {
      fr: "Quand tu envoies un message, la couche transport organise le transport des données, la couche réseau gère l’adressage IP et la couche physique transmet les signaux.",
      darija: "Mlli katsift message, couche réseau katkhdem b IP, transport kaynadem transport dyal données, w physique katkhrrej signal f câble ola Wi-Fi."
    },
    simpler: {
      fr: "Imagine sept équipes qui se passent un colis : chacune effectue une tâche. Ensemble, elles permettent aux deux appareils de communiquer.",
      darija: "B7al colis kaydouz mn 7 dyal l-marahil. Kol wa7da katdir khdma mo3ayana."
    }
  },
  {
    id: "switch-hub",
    title: "Switch et hub",
    prompt: "Quelle est la différence entre switch et hub ?",
    explanation: {
      fr: "Le hub répète le signal reçu vers les autres ports. Le switch apprend les adresses MAC et transmet normalement une trame unicast connue uniquement vers le port du destinataire.",
      darija: "Hub kay3awed signal f ga3 les ports lokhrin. Switch kayt3ellem les adresses MAC, w ila 3ref destination kayseft trame ghir l port concerné."
    },
    definition: "Un switch est un équipement de couche liaison qui commute les trames Ethernet selon sa table MAC. Un hub est un répéteur multiport de couche physique.",
    example: {
      fr: "PC1 envoie une trame à PC3. Avec un switch qui connaît la MAC de PC3, seul le port de PC3 reçoit la trame ; une destination unicast inconnue est diffusée sur les autres ports du même VLAN.",
      darija: "PC1 bgha yseft l PC3. Ila switch 3aref MAC dyal PC3, kayseft ghir lih. Ila ma3arefch destination, kaydir flooding f même VLAN."
    },
    simpler: {
      fr: "Imagine un hub comme un haut-parleur que tout le monde entend, et le switch comme un réceptionniste qui dirige un colis vers le bon bureau lorsqu’il connaît l’adresse.",
      darija: "Hub b7al micro kaysem3ouh ga3. Switch b7al mweddef li kaywssel colis l bureau s7i7 ila 3ref l'adresse."
    }
  },
  {
    id: "tcp-udp",
    title: "TCP et UDP",
    prompt: "Explique la différence entre TCP et UDP",
    explanation: {
      fr: "TCP fournit un flux d’octets fiable et ordonné grâce notamment aux acquittements et retransmissions. UDP envoie des datagrammes sans mécanisme intégré de garantie de livraison ou d’ordre.",
      darija: "TCP kay3ti transport fiable w kay3awed ysift ila chi données da3ou. UDP kayseft datagrammes bla garantie intégrée dyal livraison ola ordre."
    },
    definition: "TCP est un protocole de transport fiable et orienté connexion. UDP est un protocole de transport sans connexion qui ne garantit ni livraison ni ordre.",
    example: {
      fr: "Un transfert de fichier peut utiliser TCP pour garantir un flux fiable. Des applications interactives peuvent choisir UDP lorsqu’elles préfèrent gérer elles-mêmes les pertes et délais.",
      darija: "F transfert dyal fichier, TCP kaynfa3 bach données ywslou b ordre. Chi applications interactives kaykhtaro UDP bach ydirou gestion dyal pertes b tari9thom."
    },
    simpler: {
      fr: "TCP ressemble à un envoi avec suivi et confirmation. UDP ressemble à un envoi sans confirmation intégrée.",
      darija: "TCP b7al colis m3a confirmation. UDP b7al colis bla confirmation intégrée."
    }
  },
  {
    id: "encapsulation",
    title: "Encapsulation",
    prompt: "Explique le rôle de l’encapsulation",
    explanation: {
      fr: "Pendant l’encapsulation, les couches ajoutent des informations de contrôle aux données : par exemple un en-tête de transport, un en-tête IP puis les informations Ethernet.",
      darija: "Encapsulation hiya mlli les couches kayzido informations dyal contrôle l données, b7al ports, adresses IP w MAC."
    },
    definition: "L’encapsulation est le processus d’ajout d’informations de contrôle aux données au cours de leur passage vers les couches inférieures.",
    example: {
      fr: "Les données d’application deviennent un segment TCP, puis un paquet IP, puis une trame Ethernet. La couche physique transporte les bits sous forme de signaux.",
      darija: "Données kaywlliw segment TCP, paquet IP, trame Ethernet, w men be3d signaux f couche physique."
    },
    simpler: {
      fr: "Imagine une lettre que tu places dans plusieurs enveloppes. Chaque enveloppe ajoute les informations nécessaires à une étape du trajet.",
      darija: "Tkhayel lettre kat7etha f enveloppes. Kol enveloppe katzid informations bach twsel."
    }
  }
];
