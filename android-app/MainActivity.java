package com.mynotes.nothing;

import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  @Override
  public void onCreate(Bundle state) {
    super.onCreate(state);
    Window w = getWindow();
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = w.getAttributes();
      p.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams
          .LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      w.setAttributes(p);
    }
    hideBars();
  }

  @Override
  public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) hideBars();
  }

  private void hideBars() {
    Window w = getWindow();
    WindowInsetsControllerCompat c =
      WindowCompat.getInsetsController(w, w.getDecorView());
    c.hide(WindowInsetsCompat.Type.statusBars());
    c.setSystemBarsBehavior(
      WindowInsetsControllerCompat
        .BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  }
}
