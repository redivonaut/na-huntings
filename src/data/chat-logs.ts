// Edit this file to change the in-game chat logs shown on the page.
// The same log is mirrored in the hero and the Relay format section.
//
// minInterval / maxInterval - random delay in whole seconds between new lines
// cwl      - linkshell number, 1 to 8 (each gets its own colour)
// name     - role and world, shown as <Role@World>
// text     - the sample message shown in this local-only demo
//
// Entries are picked at random, so repeated CWLs are intentional.
// Pick CWL1 through CWL8 in the composer select to change its colour.

export const chatLogs = {
  minInterval: 2,
  maxInterval: 5,
  entries: [
    { cwl: 1, name: 'Conductor@Faerie', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 1, name: 'Relayer@Faerie', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 2, name: 'Relayer@Midgardsormr', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 2, name: 'Relayer@Gilgamesh', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 3, name: 'Spawner@Seraph', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 3, name: 'Conductor@Seraph', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 4, name: 'Relayer@Lamia', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 4, name: 'Relayer@Leviathan', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 5, name: 'Conductor@Cuchuulainn', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 5, name: 'Relayer@Cuchuulainn', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 6, name: 'Relayer@Golem', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 7, name: 'Spawner@Couerl', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 7, name: 'Relayer@Couerl', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
    { cwl: 8, name: 'Relayer@Maduin', text: 'Sample relay · Zone ( X, Y ) · Instance 1' },
  ],
};
