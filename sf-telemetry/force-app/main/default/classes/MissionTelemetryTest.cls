@IsTest
private class MissionTelemetryTest {

    private static void call(String body) {
        RestRequest req = new RestRequest();
        req.requestURI = '/services/apexrest/mission/events';
        req.httpMethod = 'POST';
        req.requestBody = Blob.valueOf(body);
        RestContext.request = req;
        RestContext.response = new RestResponse();
        MissionTelemetry.post();
    }

    @IsTest static void acceptsKnownEventTypesAndDropsUnknown() {
        String body = '{"sessionKey":"abc-123","campaign":"husch-blackwell","browser":"Chrome","events":['
            + '{"type":"session_start","mission":"M1","elapsed":0},'
            + '{"type":"page_view","page":"/o/Account/list","elapsed":5},'
            + '{"type":"goal_complete","mission":"M1","goal":"fields","elapsed":40},'
            + '{"type":"nudge_shown","mission":"M1","elapsed":50},'
            + '{"type":"nudge_followed","mission":"M1","elapsed":55},'
            + '{"type":"boundary_hit","detail":"Service app","elapsed":60},'
            + '{"type":"agent_prompt","intent":"fields_access","elapsed":65},'
            + '{"type":"agent_offscript","intent":"other","elapsed":70},'
            + '{"type":"mission_complete","mission":"M1","elapsed":90},'
            + '{"type":"not_a_real_type","elapsed":95},'
            + '{"type":"session_end","elapsed":120}]}';
        Test.startTest(); call(body); Test.stopTest();
        System.assertEquals(202, RestContext.response.statusCode, 'should accept');
        System.assertEquals(10, [SELECT COUNT() FROM Mission_Event__c], 'unknown type is dropped');
        Mission_Event__c e = [SELECT Session_Key__c, Campaign__c, Browser__c, Type__c, Mission__c, Goal__c, Elapsed_Seconds__c, Occurred__c
                              FROM Mission_Event__c WHERE Type__c = 'goal_complete' LIMIT 1];
        System.assertEquals('abc-123', e.Session_Key__c);
        System.assertEquals('husch-blackwell', e.Campaign__c);
        System.assertEquals('M1', e.Mission__c);
        System.assertEquals('fields', e.Goal__c);
        System.assertEquals(40, e.Elapsed_Seconds__c);
        System.assertNotEquals(null, e.Occurred__c);
    }

    @IsTest static void secondBatchKeepsSameSessionKey() {
        call('{"sessionKey":"dup-1","events":[{"type":"page_view","page":"/a","elapsed":1}]}');
        call('{"sessionKey":"dup-1","events":[{"type":"page_view","page":"/b","elapsed":2}]}');
        System.assertEquals(2, [SELECT COUNT() FROM Mission_Event__c WHERE Session_Key__c = 'dup-1']);
    }

    @IsTest static void clipsLongValuesAndCapsBatch() {
        String longPage = 'x'.repeat(400);
        String evs = '';
        for (Integer i = 0; i < 260; i++) evs += (i == 0 ? '' : ',') + '{"type":"page_view","page":"' + longPage + '","elapsed":' + i + '}';
        call('{"sessionKey":"big-1","campaign":"' + 'c'.repeat(200) + '","events":[' + evs + ']}');
        System.assertEquals(MissionTelemetry.MAX_EVENTS, [SELECT COUNT() FROM Mission_Event__c], 'batch capped');
        Mission_Event__c e = [SELECT Page__c, Campaign__c FROM Mission_Event__c LIMIT 1];
        System.assertEquals(120, e.Page__c.length(), 'page clipped');
        System.assertEquals(80, e.Campaign__c.length(), 'campaign clipped');
    }

    @IsTest static void toleratesBadElapsedAndEmptyEvents() {
        call('{"sessionKey":"odd-1","events":[{"type":"page_view","page":"/a","elapsed":"not-a-number"}]}');
        System.assertEquals(202, RestContext.response.statusCode);
        System.assertEquals(null, [SELECT Elapsed_Seconds__c FROM Mission_Event__c LIMIT 1].Elapsed_Seconds__c);
        call('{"sessionKey":"odd-2"}');
        System.assertEquals(202, RestContext.response.statusCode, 'missing events list is fine');
    }

    @IsTest static void rejectsMissingKeyAndBadJson() {
        call('{"events":[]}');
        System.assertEquals(400, RestContext.response.statusCode);
        call('not json at all');
        System.assertEquals(400, RestContext.response.statusCode);
        System.assertEquals(0, [SELECT COUNT() FROM Mission_Event__c]);
    }
}
