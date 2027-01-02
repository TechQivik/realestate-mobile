import { PropertyDetail } from '../../core/api/models';
import { MessageKey } from '../../core/i18n/en';

/** The app's side of the tour in section 6.3 of the design document. Angles are degrees, and yaw grows to the right. */
export interface Tour {
  scenes: Scene[];
  plan: Plan | null;
  /** Made-up content, which the screen must say. */
  sample: boolean;
}

export interface Scene {
  id: string;
  label: MessageKey;
  panorama: string;
  thumbnail: string;
  view: { yaw: number; pitch: number };
  links: SceneLink[];
}

export interface SceneLink {
  to: string;
  yaw: number;
  pitch: number;
}

/** A 3D model of the whole home, with the place of each room's sign in it. */
export interface Plan {
  model: string;
  rooms: { scene: string; position: string }[];
}

/**
 * Today a listing holds one 360 degree picture and no floor plan. When the backend has GET /api/v1/tours/:id,
 * map its scenes here and the screen shows the linked rooms.
 */
export function tourOf(home: PropertyDetail): Tour | null {
  if (!home.panorama) return null;
  return {
    sample: home.sample,
    plan: null,
    scenes: [{ id: 'main', label: 'tour.title', panorama: home.panorama, thumbnail: home.panorama, view: { yaw: 0, pitch: 0 }, links: [] }],
  };
}

const sampleScene = (id: string, yaw: number, links: SceneLink[]): Scene => ({
  id, links, label: `tour.room.${id}` as MessageKey, panorama: `sample/${id}.webp`, thumbnail: `sample/${id}-small.webp`, view: { yaw, pitch: -8 },
});

/** Pictures and model come from dev/sample-home/build.py. The angles point from each camera to the doors in it. */
export const SAMPLE_TOUR: Tour = {
  sample: true,
  scenes: [
    sampleScene('living', -84, [{ to: 'kitchen', yaw: -40, pitch: -6 }, { to: 'bedroom2', yaw: 33, pitch: -4 }, { to: 'bedroom', yaw: 66, pitch: -6 }]),
    sampleScene('kitchen', -18, [{ to: 'living', yaw: 180, pitch: -8 }]),
    sampleScene('bedroom', 148, [{ to: 'living', yaw: -79, pitch: -10 }]),
    sampleScene('bedroom2', 62, [{ to: 'living', yaw: -85, pitch: -10 }]),
  ],
  plan: {
    model: 'sample/home.glb',
    rooms: [
      { scene: 'living', position: '-0.1 0.06 0.08' },
      { scene: 'kitchen', position: '-0.16 0.06 -0.11' },
      { scene: 'bedroom', position: '0.15 0.06 0.06' },
      { scene: 'bedroom2', position: '0.15 0.06 -0.11' },
    ],
  },
};

/** Degrees between where someone looks and a link. */
export function angleBetween(a: { yaw: number; pitch: number }, b: { yaw: number; pitch: number }): number {
  const rad = Math.PI / 180;
  const cos = Math.sin(a.pitch * rad) * Math.sin(b.pitch * rad) + Math.cos(a.pitch * rad) * Math.cos(b.pitch * rad) * Math.cos((a.yaw - b.yaw) * rad);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / rad;
}
