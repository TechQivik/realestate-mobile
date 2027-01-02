import type { Viewer } from '@photo-sphere-viewer/core';
import type { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import type { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin';
import type { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import type { StereoPlugin } from '@photo-sphere-viewer/stereo-plugin';
import { Scene, SceneLink, angleBetween } from './tour';

const GAZE_DEGREES = 9;
const GAZE_MS = 1800;
/** The sign is drawn at this size, then enlarged so that it can be read from inside a VR viewer. */
const SIGN = { width: 150, height: 75 };
const signSize = (grow = 1) => ({ width: SIGN.width * 4 * grow, height: SIGN.height * 4 * grow });

export interface StageEvents {
  /** Shown by the VR view itself. */
  texts: { leave: string; rotate: string; rotateHint: string };
  label(link: SceneLink): string;
  walk(link: SceneLink): void;
  progress(percent: number): void;
  motion(on: boolean): void;
  vr(on: boolean): void;
  /** The picture is an ordinary photo, which covers only part of the sphere. */
  partial(): void;
}

/** The 360 degree picture: dragging, motion, room signs and the two-eye VR picture. */
export class TourStage {
  private scene!: Scene;
  private changing = false;
  private gazeTimer: ReturnType<typeof setInterval> | undefined;

  private constructor(
    private readonly viewer: Viewer,
    private readonly gyroscope: GyroscopePlugin,
    private readonly markers: MarkersPlugin,
    private readonly stereo: StereoPlugin,
    private readonly autorotate: AutorotatePlugin,
    private readonly events: StageEvents,
  ) {}

  /** The 3D code is large, so it loads only here. */
  static async open(container: HTMLElement, scene: Scene, events: StageEvents): Promise<TourStage> {
    const [core, gyro, marks, eyes, turn] = await Promise.all([
      import('@photo-sphere-viewer/core'),
      import('@photo-sphere-viewer/gyroscope-plugin'),
      import('@photo-sphere-viewer/markers-plugin'),
      import('@photo-sphere-viewer/stereo-plugin'),
      import('@photo-sphere-viewer/autorotate-plugin'),
    ]);
    const viewer = new core.Viewer({
      container, navbar: false, lang: { stereoNotification: events.texts.leave, pleaseRotate: events.texts.rotate, tapToContinue: events.texts.rotateHint },
      loadingTxt: '', defaultZoomLvl: 0, minFov: 25,
      plugins: [
        gyro.GyroscopePlugin, marks.MarkersPlugin, eyes.StereoPlugin,
        // null means "only when start() is called". The plugin's types leave it out.
        turn.AutorotatePlugin.withConfig({ autostartDelay: null as unknown as number, autostartOnIdle: false, autorotateSpeed: '0.6rpm' }),
      ],
    });
    const gyroscope = viewer.getPlugin<GyroscopePlugin>(gyro.GyroscopePlugin);
    const markers = viewer.getPlugin<MarkersPlugin>(marks.MarkersPlugin);
    const stereo = viewer.getPlugin<StereoPlugin>(eyes.StereoPlugin);
    const stage = new TourStage(viewer, gyroscope, markers, stereo, viewer.getPlugin<AutorotatePlugin>(turn.AutorotatePlugin), events);
    viewer.addEventListener('load-progress', ({ progress }) => events.progress(Math.round(progress)));
    viewer.addEventListener('panorama-loaded', ({ data }) => {
      const size = data.panoData as { fullWidth: number; croppedWidth: number; fullHeight: number; croppedHeight: number };
      if (size.croppedWidth < size.fullWidth * 0.98 || size.croppedHeight < size.fullHeight * 0.98) events.partial();
    });
    gyroscope.addEventListener('gyroscope-updated', ({ gyroscopeEnabled }) => events.motion(gyroscopeEnabled));
    stereo.addEventListener('stereo-updated', ({ stereoEnabled }) => stage.stereoChanged(stereoEnabled));
    markers.addEventListener('select-marker', ({ marker }) => {
      const link = stage.scene.links.find((l) => l.to === marker.id);
      if (link && !stereo.isEnabled()) events.walk(link);
    });
    try {
      await stage.show(scene);
      return stage;
    } catch (error) {
      viewer.destroy();
      throw error;
    }
  }

  /** keepView is for walking through a door: the eyes stay turned the same way. */
  async show(scene: Scene, keepView = false): Promise<void> {
    this.markers.clearMarkers();
    const position = { yaw: `${scene.view.yaw}deg`, pitch: `${scene.view.pitch}deg` };
    this.changing = true;
    try {
      await this.viewer.setPanorama(scene.panorama, keepView ? {} : { position });
    } finally {
      this.changing = false;
    }
    this.scene = scene;
    this.drawSigns();
  }

  /** Turns slowly to show that there is more to see. Any touch stops it. */
  turnSlowly(): void {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.autorotate.start();
  }

  /** Draws the signs again, for example in another language. */
  drawSigns(): void {
    this.markers.setMarkers(this.scene.links.map((link) => ({
      id: link.to,
      imageLayer: sign(this.events.label(link)),
      position: { yaw: `${link.yaw}deg`, pitch: `${link.pitch}deg` },
      size: signSize(),
    })));
  }

  hasMotion(): Promise<boolean> {
    return this.gyroscope.isSupported();
  }

  /** Call from a tap: iOS asks for permission here. Dragging keeps working when it is refused. */
  toggleMotion(): void {
    void this.gyroscope.toggle();
  }

  zoom(step: number): void {
    void this.viewer.animate({ zoom: Math.min(100, Math.max(0, this.viewer.getZoomLevel() + step)), speed: 300 });
  }

  /** Call from a tap, for the same reason. Rejects when the phone has no motion sensor or refuses access. */
  async startVr(): Promise<void> {
    this.viewer.zoom(0);
    await this.stereo.start();
  }

  stopVr(): void {
    this.stereo.stop();
  }

  close(): void {
    clearInterval(this.gazeTimer);
    this.viewer.destroy();
  }

  private stereoChanged(on: boolean): void {
    clearInterval(this.gazeTimer);
    if (on) {
      // The plugin hides the signs, but ours are part of the scene and are needed to change rooms.
      this.markers.showAllMarkers();
      this.watchGaze();
    }
    this.events.vr(on);
  }

  /** There is nothing to tap inside a VR viewer, so looking at a sign chooses it. */
  private watchGaze(): void {
    let target: SceneLink | undefined;
    let since = 0;
    this.gazeTimer = setInterval(() => {
      const { yaw, pitch } = this.viewer.getPosition();
      const look = { yaw: (yaw * 180) / Math.PI, pitch: (pitch * 180) / Math.PI };
      const seen = this.changing ? undefined : this.scene.links.find((link) => angleBetween(look, link) < GAZE_DEGREES);
      if (seen !== target) {
        for (const link of [target, seen]) {
          if (!link || !this.scene.links.includes(link)) continue;
          this.markers.updateMarker({ id: link.to, size: signSize(link === seen ? 1.25 : 1) });
        }
        target = seen;
        since = Date.now();
      } else if (seen && Date.now() - since > GAZE_MS) {
        target = undefined;
        this.events.walk(seen);
      }
    }, 100);
  }
}

/** A room sign drawn as a picture, because VR can only show what is inside the 3D scene. */
function sign(label: string): string {
  const scale = 4;
  const canvas = document.createElement('canvas');
  canvas.width = SIGN.width * scale;
  canvas.height = SIGN.height * scale;
  const pen = canvas.getContext('2d')!;
  const style = getComputedStyle(document.documentElement);
  const color = style.getPropertyValue('--ion-color-primary').trim() || '#0b57d0';
  const middle = canvas.width / 2;
  pen.fillStyle = color;
  pen.strokeStyle = '#fff';
  pen.lineWidth = 3 * scale;
  pen.beginPath();
  pen.arc(middle, 23 * scale, 20 * scale, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(middle - 8 * scale, 26 * scale);
  pen.lineTo(middle, 17 * scale);
  pen.lineTo(middle + 8 * scale, 26 * scale);
  pen.stroke();
  let size = 15;
  do pen.font = `600 ${size-- * scale}px ${getComputedStyle(document.body).fontFamily}`;
  while (pen.measureText(label).width > canvas.width - 24 * scale && size > 8);
  const width = pen.measureText(label).width + 20 * scale;
  pen.beginPath();
  pen.roundRect(middle - width / 2, 48 * scale, width, 25 * scale, 12 * scale);
  pen.fill();
  pen.fillStyle = '#fff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(label, middle, 61 * scale);
  return canvas.toDataURL('image/png');
}
