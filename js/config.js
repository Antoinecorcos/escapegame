// ===== GAME CONFIG =====
// Leave `firebase: null` to play in LOCAL MODE (all tabs of one browser share the game: handy for testing).
// For the real game (phones + projector), paste your Firebase web config here (see README.md).
window.GAME_CONFIG = {
  gameId: 'main', // change it to start a fresh game space (e.g. 'group1', 'group2')
  durationMinutes: 30,
  firebase: {
    apiKey: 'AIzaSyD5b8mK9SHl7puPA0ghf11GOm6UxHdOn3o',
    authDomain: 'escape-game-a584b.firebaseapp.com',
    databaseURL: 'https://escape-game-a584b-default-rtdb.europe-west1.firebasedatabase.app',
    projectId: 'escape-game-a584b',
    storageBucket: 'escape-game-a584b.firebasestorage.app',
    messagingSenderId: '9645906188',
    appId: '1:9645906188:web:24ace776c5f17576711129',
  },
  // To test on one computer without Firebase (all tabs share the game), replace the block above with: firebase: null,
};
