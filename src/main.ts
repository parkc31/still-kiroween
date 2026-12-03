import { mountPanel } from './panel/boot';
import './panel/styles.css';
import { applyRecordMode } from './panel/recordMode';

const root = document.getElementById('app');
applyRecordMode(window.location.search, document.documentElement);
if (root !== null) mountPanel(root);
