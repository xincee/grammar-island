package cn.lumingxueyu.preview;
import java.time.ZonedDateTime;
public class ReminderTimeTest {
    private static void check(boolean value){ if(!value) throw new AssertionError(); }
    public static void main(String[] args){
        ZonedDateTime now=ZonedDateTime.parse("2026-12-31T20:00:00+08:00[Asia/Shanghai]");
        check(ReminderTime.next(now,1201).equals(now.plusMinutes(1)));
        check(ReminderTime.next(now,1200).equals(now.plusDays(1)));
        check(ReminderTime.next(now,0).equals(now.plusHours(4)));
        for(int i=0;i<1440;i++){
            ZonedDateTime target=ReminderTime.next(now,i);
            check(target.isAfter(now)&&target.getHour()*60+target.getMinute()==i);
            check(!target.isAfter(now.plusDays(1)));
        }
        check(!ReminderTime.valid(-1)&&!ReminderTime.valid(1440));
        long planned=now.toInstant().toEpochMilli();
        check(ReminderTime.deliver(planned+20000,planned,1200,1200));
        check(!ReminderTime.deliver(planned-1,planned,1200,1200));
        check(!ReminderTime.deliver(planned+3600000,planned,1200,1200));
        check(!ReminderTime.deliver(planned+500,planned,1201,1200));
        check(!ReminderTime.deliver(planned+500,planned,-1,-1));
        System.out.println("PASS 1440 daily minute choices, midnight, rollover, stale and cancelled alarms");
    }
}
