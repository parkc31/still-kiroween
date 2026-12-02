import { mountPanel } from './panel/boot';
import './panel/styles.css';

const root = document.getElementById('app');
if (root !== null) mountPanel(root);
