import json,sys,tempfile,threading,unittest,uuid
from unittest.mock import patch
from types import SimpleNamespace
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from pilot_api import Pilot
from interview_studio import Studio,validate,load_environment,CATALOGUE
class StudioTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.pilot=Pilot(Path(self.temp.name)/'db.sqlite',lambda *args:[],lambda id:None,threading.BoundedSemaphore(2));self.env={'GEMINI_API_KEY':'test-only','GEMINI_STUDIO_ENABLED':'true'};self.studio=Studio(self.pilot,self.env,lambda s:{'token':'auth_tokens/test'})
        with self.pilot.db() as db:db.execute("INSERT INTO billing_subscriptions VALUES ('alice','cus_test','sub_test','active',strftime('%s','now')+86400,0,datetime('now'))")
    def tearDown(self):self.pilot.pool.shutdown(wait=True);self.temp.cleanup()
    def body(self,**patch):return dict(role='qa-sdet',round='technical',domain='Investment Banking',language='java',company='SMBC',level='senior',mode='text',minutes=5,focus='',consent=True,requestId=str(uuid.uuid4()),**patch)
    def test_paid_interviews_resume_server_moderated_sessions_with_owner_checks(self):
        body=self.body()
        with self.pilot.db() as db:db.execute("INSERT INTO studio_paid_previews(user_id,id,selection,month,reserved_pence,created_at,updated_at,question,questions_issued) VALUES ('alice',?,?,strftime('%Y-%m','now'),0,datetime('now'),datetime('now'),'How do you test retries?',1)",(body['requestId'],json.dumps(body)))
        a,status=self.studio.post('alice','/api/studio/session',body);self.assertEqual(status,200);self.assertTrue(a['moderated']);self.assertNotIn('token',a)
        self.assertEqual(self.studio.post('bob','/api/studio/end',{'sessionId':a['sessionId']})[1],404)
        self.assertEqual(self.studio.post('alice','/api/studio/end',{'sessionId':a['sessionId']})[1],200)
        self.assertEqual(self.studio.post('alice','/api/studio/session',self.body())[0]['sessionId'],a['sessionId'])

    def test_adapter_failure_does_not_leak_diagnostics_or_credentials(self):
        with patch('interview_studio.subprocess.run',return_value=SimpleNamespace(returncode=1,stdout='secret diagnostic',stderr='provider-key')):
            body,status=self.studio.post('alice','/api/studio/session',self.body())
        self.assertEqual(status,503);self.assertNotIn('secret',json.dumps(body));self.assertNotIn('provider-key',json.dumps(body))

    def test_paid_sensitive_setup_is_refused_before_provider_processing(self):
        body=self.body();body['focus']='password=private-value-for-test'
        result,status=self.studio.post('alice','/api/studio/session',body)
        self.assertEqual(status,422);self.assertEqual(result['code'],'content_blocked');self.assertNotIn('private-value-for-test',json.dumps(result))
        with self.pilot.db() as db:self.assertEqual(db.execute('SELECT count(*) FROM studio_paid_previews').fetchone()[0],0)

    def test_plan_budget_survives_deletion(self):
        with self.pilot.db() as db:db.execute("DELETE FROM billing_subscriptions WHERE user_id='alice'")
        self.env['GEMINI_STUDIO_BUDGET_PENCE']='100';body=self.body();body['taskIds']=['2-01-find-duplicate-trade-ids-in-second-occurrence-order'];self.assertEqual(self.studio.post('alice','/api/studio/plan',body)[1],200);self.assertEqual(self.studio.post('alice','/api/studio/session',self.body())[1],429);self.pilot.delete('alice')
        with self.pilot.db() as db:
            row=db.execute('SELECT user_id,reserved_pence FROM studio_plans').fetchone();self.assertTrue(row['user_id'].startswith('deleted-'));self.assertEqual(row['reserved_pence'],10)
    def test_consent_and_company_bounds(self):
        for patch in ({'company':'x'*121},{'consent':False}):
            body=self.body();body.update(patch)
            with self.assertRaises(ValueError):validate(body)
    def test_it_roles_business_sectors_and_saved_domain_migration(self):
        for role in CATALOGUE['roles']:
            for domain in CATALOGUE['domains']:
                body=self.body();body.update(role=role['id'],domain=domain)
                self.assertEqual(validate(body)['domain'],domain)
        for previous,current in CATALOGUE['legacyDomainAliases'].items():
            body=self.body();body['domain']=previous
            self.assertEqual(validate(body)['domain'],current)
        for domain in ('Invented sector',[],{}):
            body=self.body();body['domain']=domain
            with self.assertRaises(ValueError):validate(body)
    def test_both_paid_and_free_interviews_use_the_shared_moderated_adapter(self):
        with patch.object(self.studio,'question_request',return_value=({'moderated':True},200)) as adapter:
            self.assertEqual(self.studio.post('alice','/api/studio/session',self.body())[1],200)
            self.assertEqual(adapter.call_args[0][1],'/api/studio/session')
            self.assertEqual(self.studio.post('alice','/api/studio/preview/answer',{'answer':'Use placeholders.'})[1],200)
            self.assertEqual(adapter.call_args[0][1],'/api/studio/preview/answer')

    def test_question_bank_bridge_preserves_basic_and_pro_access(self):
        common,status=self.studio.question_request('bob','/api/question-bank',{'scope':'common'})
        self.assertEqual(status,200);self.assertEqual(len(common['questions']),36)
        denied,status=self.studio.question_request('bob','/api/question-bank',{'scope':'company','company':'smbc'})
        self.assertEqual(status,402);self.assertEqual(denied['questions'],[])
        paid,status=self.studio.question_request('alice','/api/question-bank',{'scope':'company','company':'smbc'})
        self.assertEqual(status,200);self.assertEqual(len(paid['questions']),4);self.assertTrue(all(q['companyId']=='smbc' for q in paid['questions']))
    def test_free_question_status_and_consent_use_shared_local_adapter(self):
        with self.pilot.db() as db:
            db.execute("DELETE FROM billing_subscriptions WHERE user_id='alice'")
            db.execute("INSERT INTO studio_trials VALUES ('alice',?,datetime('now'))",(str(uuid.uuid4()),))
        self.assertEqual(self.studio.status('alice')['remaining'],1)
        body=self.body();body['consent']=False
        result,status=self.studio.post('alice','/api/studio/session',body)
        self.assertEqual(status,400);self.assertIn('Confirm',result['error'])
