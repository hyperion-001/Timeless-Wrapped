import base64, json, struct, sys, tempfile, unittest, zlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.catalog import audit

class CatalogTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.chars=self.root/'master'/'characters'
        self.worlds=self.root/'master'/'worlds'
        self.chars.mkdir(parents=True)
        self.worlds.mkdir()

    def card(self,name,book=None,**data):
        if book: data['extensions']={'world':book}
        raw=json.dumps({'data':dict(name=name,**data)}).encode()
        payload=b'ccv3\0'+base64.b64encode(raw)
        (self.chars/(name+'.png')).write_bytes(b'\x89PNG\r\n\x1a\n'+struct.pack('>I',len(payload))+
            b'tEXt'+payload+struct.pack('>I',zlib.crc32(b'tEXt'+payload))+b'\0\0\0\0IEND')
    def book(self,name,root=None):
        (self.worlds if root is None else root).joinpath(name+'.json').write_text(json.dumps(
            {'entries':{'0':{'content':'Yandere','disable':True},'1':{'comment':'World','content':'Ravenwood. Gothic fantasy. SECRET'}}}))
    def read(self,shared=None):
        return audit(self.chars,self.worlds,shared,['Ravenwood','Lindenfold'])['cards']

    def test_evidence(self):
        self.card('A','Z-Hype-My-Cast',creator_notes='<p>Tsundere SECRET</p>',first_mes='Slow burn',
            alternate_greetings=['flirting'],character_book={'entries':[{'content':'Stoic'}]})
        self.card('B','Z-Hype-My-Cast.json')
        self.book('Z-Hype-My-Cast')
        a,b=self.read()
        self.assertEqual(a['creator'],'Hype')
        self.assertEqual(a['world'],'Ravenwood')
        self.assertEqual(a['sharedBookGroups'],b['sharedBookGroups'])
        self.assertEqual(a['status'],'pending')
        self.assertEqual(set(a['traits']),{'Stoic','Tsundere','Flirt'})
        self.assertEqual(a['evidence']['Slow Burn'],['opening'])
        self.assertIn('Gothic',a['tags'])
        self.assertNotIn('SECRET',json.dumps(a))

    def test_ambiguity(self):
        self.card('A')
        self.book('Z-Mary-A')
        self.book('Z-Amir-A')
        a,=self.read()
        self.assertIn('ambiguous-link',a['flags'])
        self.assertIsNone(a['creator'])
        self.assertFalse(a['tags'])

    def test_boundary(self):
        self.card('A','Z-Pat-A')
        self.book('Z-Pat-A',self.root)
        (self.worlds/'Z-Pat-A.json').symlink_to(self.root/'Z-Pat-A.json')
        self.assertIn('book-skipped',self.read()[0]['flags'])
        self.assertEqual(self.read(self.root)[0]['creator'],'Pat')
        (self.chars/'B.png').symlink_to(self.chars/'A.png')
        self.assertIn('card-skipped',self.read()[1]['flags'])
        self.card('C','../Z-Pat-A')
        self.assertIn('invalid-link',self.read()[2]['flags'])

    def test_caps_and_malformed(self):
        (self.chars/'A.json').write_text(json.dumps({'name':'A','first_mes':'a'*501+' Yandere'}))
        (self.chars/'B.png').write_bytes(b'bad')
        self.book('Z-Pat-A')
        a,b=self.read()
        self.assertNotIn('Yandere',a['traits'])
        self.assertIn('inferred-link',a['flags'])
        self.assertIn('card-skipped',b['flags'])
