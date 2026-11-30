/*
 * Edit this file to change the in-game chat logs shown on the page.
 * The same log is displayed in the hero and at the top of the Relay format section.
 *
 * interval - seconds between new lines (timestamps use the viewer's local time)
 * cwl      - linkshell label, e.g. "CWL1"
 * name     - in-game name and world, shown as <Name@World>
 * text     - the relay message itself
 * placeholder: true - renders the line in muted style
 *
 * These are placeholder samples. Replace them with your own logs.
 */
window.NA_HUNT_LOGS = {
  interval: 5,
  entries: [
    { cwl: "CWL1", name: "Conductor@Faerie", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" },
    { cwl: "CWL1", name: "Relayer@Midgardsormr", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" },
    { cwl: "CWL2", name: "Conductor@Seraph", text: "Hunt train - Dynamis - Seraph - Aetheryte ( 9.6, 11.2 )" },
    { cwl: "CWL1", name: "Relayer@Lamia", text: "Boss FATE - Primal - Lamia - C_FIELD ( 18.2, 22.7 )" },
    { cwl: "CWL2", name: "Conductor@Cuchuulainn", text: "S rank - Dynamis - Cuchuulainn - The Appyane ( 12.8, 30.1 )" },
    { cwl: "CWL1", name: "Relayer@Gilgamesh", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" }
  ]
};
