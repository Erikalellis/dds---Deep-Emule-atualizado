/**
 * Deep Emule 2026 - Entry Point
 * V3.5.2-SAFE-BOOT-MARKER
 */
console.log('V3.5.2-SAFE-BOOT-MARKER-START');
import 'react-native-gesture-handler';
import "./global.css";
import Feather from 'react-native-vector-icons/Feather';
console.log('V3.5.2-SAFE-BOOT-MARKER-START');
console.log('FEATHER_MOCK_CHECK:', typeof Feather);
import { AppRegistry } from 'react-native';
import App from './App';

console.log('V3.5.2-SAFE-BOOT-MARKER-APP-IMPORT-DONE');

// Garantir que o nome do componente corresponda ao definido no MainActivity.kt
AppRegistry.registerComponent('main', () => App);
console.log('V3.5.2-SAFE-BOOT-MARKER-REGISTERED');
