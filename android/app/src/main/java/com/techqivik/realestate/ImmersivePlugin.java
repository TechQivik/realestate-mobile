package com.techqivik.realestate;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Opens 3D models in Google Scene Viewer, and prepares the screen for a VR viewer. See immersive.ts. */
@CapacitorPlugin(name = "Immersive")
public class ImmersivePlugin extends Plugin {

    /**
     * Scene Viewer asks for the camera itself, so this app needs no camera permission. With ar_preferred it shows
     * the model in 3D on a phone without AR. https://developers.google.com/ar/develop/java/scene-viewer
     */
    @PluginMethod
    public void openModel(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://")) {
            call.reject("An https address is needed");
            return;
        }
        Uri viewer = Uri.parse("https://arvr.google.com/scene-viewer/1.0")
            .buildUpon()
            .appendQueryParameter("file", url)
            .appendQueryParameter("mode", "ar_preferred")
            .appendQueryParameter("resizable", "false")
            .appendQueryParameter("title", call.getString("title", ""))
            .build();
        Intent intent = new Intent(Intent.ACTION_VIEW, viewer).setPackage("com.google.android.googlequicksearchbox");
        boolean opened = true;
        try {
            getActivity().startActivity(intent);
        } catch (ActivityNotFoundException e) {
            opened = false;
        }
        call.resolve(new JSObject().put("opened", opened));
    }

    @PluginMethod
    public void setVrMode(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            apply(on);
            call.resolve();
        });
    }

    private void apply(boolean on) {
        Activity activity = getActivity();
        Window window = activity.getWindow();
        activity.setRequestedOrientation(
            on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        );
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        if (on) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            bars.show(WindowInsetsCompat.Type.systemBars());
        }
    }
}
