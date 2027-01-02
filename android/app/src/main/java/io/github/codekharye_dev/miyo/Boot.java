package io.github.codekharye_dev.miyo;

import android.content.*;

/** Telefon yenidən yananda, saat dəyişəndə və app yenilənəndə xatırlatmalar yenidən qurulur. */
public class Boot extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { String a = String.valueOf(i.getAction()); if (a.startsWith("android.intent.action.")) Alerts.arm(c); }
}
