/*
 * Edit this file to change the in-game chat logs shown on the page.
 * The same log is mirrored in the hero and the Relay format section.
 *
 * minInterval / maxInterval - random delay in whole seconds between new lines
 * cwl      - linkshell number, 1 to 8 (each gets its own colour)
 * name     - role and world, shown as <Role@World>
 * text     - the message (placeholder for now)
 *
 * Entries are picked at random, so repeated CWLs are intentional.
 * Type /cwl1 through /cwl8 in the composer to change its colour.
 */
window.NA_HUNT_LOGS = {
  minInterval: 2,
  maxInterval: 5,
  entries: [
    { cwl: 1, name: "Conductor@Faerie", text: "PLACEHOLDER" },
    { cwl: 1, name: "Relayer@Faerie", text: "PLACEHOLDER" },
    { cwl: 2, name: "Relayer@Midgardsormr", text: "PLACEHOLDER" },
    { cwl: 2, name: "Relayer@Gilgamesh", text: "PLACEHOLDER" },
    { cwl: 3, name: "Spawner@Seraph", text: "PLACEHOLDER" },
    { cwl: 3, name: "Conductor@Seraph", text: "PLACEHOLDER" },
    { cwl: 4, name: "Relayer@Lamia", text: "PLACEHOLDER" },
    { cwl: 4, name: "Relayer@Leviathan", text: "PLACEHOLDER" },
    { cwl: 5, name: "Conductor@Cuchuulainn", text: "PLACEHOLDER" },
    { cwl: 5, name: "Relayer@Cuchuulainn", text: "PLACEHOLDER" },
    { cwl: 6, name: "Relayer@Golem", text: "PLACEHOLDER" },
    { cwl: 7, name: "Spawner@Couerl", text: "PLACEHOLDER" },
    { cwl: 7, name: "Relayer@Couerl", text: "PLACEHOLDER" },
    { cwl: 8, name: "Relayer@Maduin", text: "PLACEHOLDER" }
  ]
};
