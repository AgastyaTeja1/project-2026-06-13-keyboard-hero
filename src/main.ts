import { Engine } from './game/engine.js';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Canvas element not found');

const engine = new Engine(canvas);
engine.start();
