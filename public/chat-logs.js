/*
 * Chat logs shown on the landing page.
 * Edit this file to add or replace logs — no build step required.
 *
 * time  - timestamp shown in brackets, e.g. "7:31 AM"
 * cwl   - linkshell label, e.g. "CWL1"
 * name  - in-game name and world, shown as <Name@World>
 * text  - the relay message itself
 *
 * These are placeholder samples. Replace them with your own logs.
 */
window.NA_HUNT_LOGS = {
  hero: [
    { time: "7:31 AM", cwl: "CWL1", name: "Conductor@Faerie", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" },
    { time: "7:33 AM", cwl: "CWL1", name: "Relayer@Midgardsormr", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" },
    { time: "8:02 AM", cwl: "CWL2", name: "Conductor@Seraph", text: "Hunt train - Dynamis - Seraph - Aetheryte ( 9.6, 11.2 )" },
    { time: "8:14 AM", cwl: "CWL1", name: "Relayer@Lamia", text: "Boss FATE - Primal - Lamia - C_FIELD ( 18.2, 22.7 )" }
  ],
  format: [
    { time: "7:31 AM", cwl: "CWL1", name: "Conductor@Faerie", text: "S rank - Aether - Faerie - Yak T'el ( 21.5, 28.4 )" },
    { time: "8:02 AM", cwl: "CWL2", name: "Conductor@Seraph", text: "Hunt train - Dynamis - Seraph - Seraph ( 9.6, 11.2 )" },
    { time: "8:14 AM", cwl: "CWL1", name: "Relayer@Lamia", text: "Boss FATE - Primal - Lamia - C_FIELD ( 18.2, 22.7 )" },
    { time: "--:--", cwl: "CWL1", name: "Name@World", text: "Type - Data center - World - Zone ( X, Y )", placeholder: true }
  ]
};
