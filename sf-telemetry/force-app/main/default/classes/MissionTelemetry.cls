/**
 * Anonymous usage telemetry for the Mission Mode sandbox (HB Day 2 demo).
 * POST /services/apexrest/mission/events   (public, via the HB Mission Telemetry Salesforce Site guest user)
 *
 * Body: {"sessionKey":"<uuid>","campaign":"...","browser":"...",
 *        "events":[{"type":"page_view","mission":"M1","goal":"fields","page":"/o/Account/list","intent":"fields","detail":"...","elapsed":12}]}
 *
 * Insert-only by design: guest users may create records but not update them, so sessions are
 * reported by grouping events on Session Key. No typed prompt text is ever accepted or stored,
 * only the matched intent id.
 */
@RestResource(urlMapping='/mission/events')
global without sharing class MissionTelemetry {

    private static final Set<String> TYPES = new Set<String>{
        'session_start','page_view','goal_complete','mission_complete','nudge_shown','nudge_followed',
        'boundary_hit','agent_prompt','agent_offscript','session_end','wrong_click','step_assist','state','record_edit'};
    @TestVisible private static final Integer MAX_EVENTS = 200;

    @HttpPost
    global static void post() {
        RestResponse res = RestContext.response;
        res.addHeader('Content-Type', 'application/json');
        res.addHeader('Access-Control-Allow-Origin', '*');
        try {
            Map<String, Object> body = (Map<String, Object>) JSON.deserializeUntyped(RestContext.request.requestBody.toString());
            String key = clip((String) body.get('sessionKey'), 36);
            if (String.isBlank(key)) { res.statusCode = 400; res.responseBody = Blob.valueOf('{"error":"sessionKey required"}'); return; }
            String campaign = clip((String) body.get('campaign'), 80);
            String browser = clip((String) body.get('browser'), 120);
            List<Object> raw = (List<Object>) body.get('events');
            if (raw == null) raw = new List<Object>();

            List<Mission_Event__c> evs = new List<Mission_Event__c>();
            for (Object o : raw) {
                if (evs.size() >= MAX_EVENTS) break;
                Map<String, Object> e = (Map<String, Object>) o;
                String t = (String) e.get('type');
                if (!TYPES.contains(t)) continue;
                evs.add(new Mission_Event__c(
                    Session_Key__c = key, Campaign__c = campaign, Browser__c = browser, Type__c = t,
                    Mission__c = clip((String) e.get('mission'), 20), Goal__c = clip((String) e.get('goal'), 60),
                    Page__c = clip((String) e.get('page'), 120), Intent__c = clip((String) e.get('intent'), 60),
                    Detail__c = clip((String) e.get('detail'), 120), Elapsed_Seconds__c = num(e.get('elapsed')),
                    Occurred__c = System.now()));
            }
            if (!evs.isEmpty()) insert evs;
            res.statusCode = 202;
            res.responseBody = Blob.valueOf('{"accepted":' + evs.size() + '}');
        } catch (Exception ex) {
            res.statusCode = 400;
            res.responseBody = Blob.valueOf('{"error":"bad request"}');
        }
    }

    private static Decimal num(Object o) {
        try { return o == null ? null : Decimal.valueOf(String.valueOf(o)); } catch (Exception e) { return null; }
    }
    private static String clip(String v, Integer n) { return v == null ? null : (v.length() > n ? v.substring(0, n) : v); }
}
