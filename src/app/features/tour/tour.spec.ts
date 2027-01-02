import { PropertyDetail } from '../../core/api/models';
import { SAMPLE_TOUR, angleBetween, tourOf } from './tour';

describe('tour', () => {
  it('shows a listing only what it has, and never the sample', () => {
    const home = { id: '1', title: 'Flat', sample: false, panorama: 'https://img.test/360.jpg' } as PropertyDetail;
    expect(tourOf(home)).toMatchObject({ sample: false, plan: null, scenes: [{ panorama: 'https://img.test/360.jpg', links: [] }] });
    expect(tourOf({ ...home, panorama: null })).toBeNull();
  });

  it('lets you walk from every sample room to another and back', () => {
    const rooms = new Map(SAMPLE_TOUR.scenes.map((scene) => [scene.id, scene]));
    for (const scene of rooms.values()) {
      expect(scene.links.length).toBeGreaterThan(0);
      for (const link of scene.links) expect(rooms.get(link.to)?.links.map((l) => l.to)).toContain(scene.id);
    }
    expect(SAMPLE_TOUR.plan?.rooms.map((r) => r.scene).sort()).toEqual([...rooms.keys()].sort());
  });

  it('measures the angle across the seam of the picture', () => {
    expect(angleBetween({ yaw: 179, pitch: 0 }, { yaw: -179, pitch: 0 })).toBeCloseTo(2);
    expect(angleBetween({ yaw: 350, pitch: 0 }, { yaw: -10, pitch: 5 })).toBeCloseTo(5);
  });
});
