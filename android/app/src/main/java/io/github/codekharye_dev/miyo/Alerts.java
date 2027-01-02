package io.github.codekharye_dev.miyo;

import android.app.*;
import android.content.*;
import org.json.*;

/** Xatırlatmalar: siyahı telefonda saxlanılır, hər dəfə yalnız ən yaxını zəngə qoyulur. App bağlı olanda da işləyir. */
public class Alerts extends BroadcastReceiver {
    private static final String CHANNEL = "xatirlatma";
    static void channel(Context c) {
        NotificationChannel n = new NotificationChannel(CHANNEL, "Xatırlatmalar", NotificationManager.IMPORTANCE_HIGH);
        n.setDescription("Təqvimdəki hadisələr və taymerlər");
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }
    private static SharedPreferences box(Context c) { return c.getSharedPreferences("alerts", Context.MODE_PRIVATE); }
    private static JSONArray list(Context c) { try { return new JSONArray(box(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); } }
    /** Səhifədən gələn yeni siyahı: [{id, at, title, body}]. "10 dəq sonra" ilə təxirə salınanlar qalır. */
    static synchronized void plan(Context c, JSONArray fresh) {
        JSONArray out = new JSONArray(), old = list(c);
        for (int k = 0; fresh != null && k < Math.min(200, fresh.length()); k++) if (fresh.optJSONObject(k) != null) out.put(fresh.optJSONObject(k));
        for (int k = 0; k < old.length(); k++) if (old.optJSONObject(k).optBoolean("snoozed")) out.put(old.optJSONObject(k));
        save(c, out);
    }
    private static void save(Context c, JSONArray l) { box(c).edit().putString("list", l.toString()).apply(); arm(c); }
    private static PendingIntent wake(Context c) { return PendingIntent.getBroadcast(c, 1, new Intent(c, Alerts.class).setAction("due"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    static synchronized void arm(Context c) {
        JSONArray l = list(c); long first = Long.MAX_VALUE;
        for (int k = 0; k < l.length(); k++) first = Math.min(first, l.optJSONObject(k).optLong("at", Long.MAX_VALUE));
        AlarmManager a = c.getSystemService(AlarmManager.class); a.cancel(wake(c));
        if (first == Long.MAX_VALUE) return;
        first = Math.max(first, System.currentTimeMillis() + 500);
        if (android.os.Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, first, wake(c));
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, first, wake(c));
    }
    private static synchronized void due(Context c) {
        JSONArray l = list(c), rest = new JSONArray(); long now = System.currentTimeMillis();
        for (int k = 0; k < l.length(); k++) {
            JSONObject x = l.optJSONObject(k); long at = x.optLong("at", 0);
            if (at > now + 1000) { rest.put(x); continue; }
            // Telefon sönülü qalıbsa, 6 saatdan köhnə xatırlatma göstərilmir.
            if (now - at < 6 * 3600_000L) show(c, x);
        }
        save(c, rest);
    }
    private static void show(Context c, JSONObject x) {
        int id = x.optString("id").hashCode();
        PendingIntent open = PendingIntent.getActivity(c, id, new Intent(c, Main.class).putExtra("event", x.optString("id")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent later = PendingIntent.getBroadcast(c, id, new Intent(c, Alerts.class).setAction("later").putExtra("x", x.toString()), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_bell).setColor(0xFF6C5FC7).setContentTitle(x.optString("title")).setContentText(x.optString("body")).setStyle(new Notification.BigTextStyle().bigText(x.optString("body")))
            .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setContentIntent(open).addAction(new Notification.Action.Builder(null, "10 dəq sonra", later).build()).build();
        c.getSystemService(NotificationManager.class).notify(id, n);
    }
    @Override public void onReceive(Context c, Intent i) {
        channel(c);
        if ("due".equals(i.getAction())) due(c);
        if ("later".equals(i.getAction())) try {
            JSONObject x = new JSONObject(i.getStringExtra("x"));
            c.getSystemService(NotificationManager.class).cancel(x.optString("id").hashCode());
            JSONArray l = list(c); l.put(x.put("at", System.currentTimeMillis() + 600_000L).put("snoozed", true)); save(c, l);
        } catch (JSONException e) { }
    }
}
