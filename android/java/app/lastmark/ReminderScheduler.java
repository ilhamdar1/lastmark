package app.lastmark;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

final class ReminderScheduler {
    static final String CHANNEL = "reminders";
    private static final String PREFS = "lastmark_reminders";
    private static final String KEY = "payload";

    private ReminderScheduler() {}

    static void ensureChannel(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Pengingat", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Pengingat dari Lastmark");
        nm.createNotificationChannel(ch);
    }

    static void sync(Context c, String json) {
        ensureChannel(c);
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray prev = parse(sp.getString(KEY, "[]"));
        JSONArray next = parse(json);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = 0; i < prev.length(); i++) {
            JSONObject o = prev.optJSONObject(i);
            if (o == null) continue;
            PendingIntent old = PendingIntent.getBroadcast(c, o.optString("id").hashCode(),
                    new Intent(c, ReminderReceiver.class), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (old != null) { am.cancel(old); old.cancel(); }
        }
        long now = System.currentTimeMillis();
        JSONArray keep = new JSONArray();
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        for (int i = 0; i < next.length(); i++) {
            JSONObject o = next.optJSONObject(i);
            if (o == null) continue;
            String id = o.optString("id");
            long at = o.optLong("at");
            if (id.isEmpty() || at <= now) continue;
            keep.put(o);
            Intent intent = new Intent(c, ReminderReceiver.class).putExtra("id", id).putExtra("title", o.optString("title"));
            PendingIntent pi = PendingIntent.getBroadcast(c, id.hashCode(), intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
        sp.edit().putString(KEY, keep.toString()).apply();
    }

    static void reschedule(Context c) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = sp.getString(KEY, "[]");
        sp.edit().putString(KEY, "[]").apply();
        sync(c, json);
    }

    private static JSONArray parse(String s) {
        try { return new JSONArray(s == null ? "[]" : s); } catch (Exception e) { return new JSONArray(); }
    }
}
