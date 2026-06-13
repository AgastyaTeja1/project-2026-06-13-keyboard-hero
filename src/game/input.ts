import type { InputState, LaneIndex } from '../types/index.js';
import { LANE_KEYS, LANE_COUNT } from './constants.js';

function makeInputState(): InputState {
  return {
    lanes: [false, false, false, false],
    justPressed: [false, false, false, false],
    justReleased: [false, false, false, false],
  };
}

export class InputManager {
  private state: InputState = makeInputState();
  private pendingPressed: Set<LaneIndex> = new Set();
  private pendingReleased: Set<LaneIndex> = new Set();

  constructor() {
    window.addEventListener('keydown', this.onKeyDown.bind(this));
    window.addEventListener('keyup', this.onKeyUp.bind(this));
  }

  private laneForKey(key: string): LaneIndex | null {
    const idx = LANE_KEYS.indexOf(key as (typeof LANE_KEYS)[number]);
    if (idx === -1) return null;
    return idx as LaneIndex;
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    const lane = this.laneForKey(e.key.toLowerCase());
    if (lane === null) return;
    if (!this.state.lanes[lane]) {
      this.pendingPressed.add(lane);
    }
    this.state.lanes[lane] = true;
  }

  private onKeyUp(e: KeyboardEvent): void {
    const lane = this.laneForKey(e.key.toLowerCase());
    if (lane === null) return;
    this.pendingReleased.add(lane);
    this.state.lanes[lane] = false;
  }

  flush(): InputState {
    const justPressed: InputState['justPressed'] = [false, false, false, false];
    const justReleased: InputState['justReleased'] = [false, false, false, false];

    for (let i = 0; i < LANE_COUNT; i++) {
      justPressed[i as LaneIndex] = this.pendingPressed.has(i as LaneIndex);
      justReleased[i as LaneIndex] = this.pendingReleased.has(i as LaneIndex);
    }

    this.pendingPressed.clear();
    this.pendingReleased.clear();

    this.state = {
      lanes: [...this.state.lanes] as InputState['lanes'],
      justPressed,
      justReleased,
    };

    return this.state;
  }

  isKeyJustPressed(key: string): boolean {
    const lane = this.laneForKey(key.toLowerCase());
    if (lane === null) return false;
    return this.state.justPressed[lane];
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown.bind(this));
    window.removeEventListener('keyup', this.onKeyUp.bind(this));
  }
}
