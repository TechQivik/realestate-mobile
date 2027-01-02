import { registerPlugin } from '@capacitor/core';

/** The phone's own AR viewer and VR screen mode: ImmersivePlugin.java on Android, ImmersivePlugin.swift on iOS. */
export interface ImmersivePlugin {
  /**
   * Opens a 3D model in Google Scene Viewer (Android, needs the https address of a .glb) or AR Quick Look
   * (iOS, needs the path of a .usdz inside the app). opened is false when the phone has no such viewer.
   */
  openModel(options: { url: string; file: string; title: string }): Promise<{ opened: boolean }>;
  /** Sideways, full screen and always on while the phone is in a VR viewer. */
  setVrMode(options: { on: boolean }): Promise<void>;
}

export const Immersive = registerPlugin<ImmersivePlugin>('Immersive');
